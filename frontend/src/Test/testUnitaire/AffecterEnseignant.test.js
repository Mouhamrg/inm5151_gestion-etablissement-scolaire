import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import AffecterEnseignant from '../../AffecterEnseignant';
import '@testing-library/jest-dom';

global.fetch = jest.fn();
global.alert = jest.fn();

const mockEnseignants = [{ id: 1, nom: 'Doe', prenom: 'John' }];
const mockClasses = [{ id: 1, nom: 'Classe A', niveau: '6e' }];

describe('Composant AffecterEnseignant', () => {
  beforeEach(() => {
    fetch.mockClear();
    global.alert.mockClear();
    fetch.mockImplementation((url) => {
      if (url.includes('/api/enseignants')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockEnseignants) });
      }
      if (url.includes('/api/classes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockClasses) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
  });

  it('doit afficher les listes déroulantes d\'enseignants et de classes', async () => {
    await act(async () => {
      render(<AffecterEnseignant />);
    });

    expect(screen.getByText('Affecter un enseignant à une classe')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Classe A (6e)')).toBeInTheDocument();
    });
  });

  it('doit afficher une alerte si un champ manque à la soumission', async () => {
    await act(async () => {
      render(<AffecterEnseignant />);
    });

    await waitFor(() => expect(screen.getByText('John Doe')).toBeInTheDocument());

    const btnAffecter = screen.getByText('Affecter');
    await act(async () => {
      fireEvent.click(btnAffecter);
    });

    expect(global.alert).toHaveBeenCalledWith('Veuillez sélectionner un enseignant, une classe et saisir une matière');
  });

  it('doit appeler l\'API et afficher un succès lors de l\'affectation', async () => {
    await act(async () => {
      render(<AffecterEnseignant />);
    });

    await waitFor(() => expect(screen.getByText('John Doe')).toBeInTheDocument());

    const selectEnseignant = screen.getAllByRole('combobox')[0];
    const selectClasse = screen.getAllByRole('combobox')[1];
    const inputMatiere = screen.getByPlaceholderText('Ex : Mathématiques');

    fireEvent.change(selectEnseignant, { target: { value: '1' } });
    fireEvent.change(selectClasse, { target: { value: '1' } });
    fireEvent.change(inputMatiere, { target: { value: 'Maths' } });

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Succès' }),
    });

    const btnAffecter = screen.getByText('Affecter');
    await act(async () => {
      fireEvent.click(btnAffecter);
    });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        'http://127.0.0.1:5000/api/affectations/enseignant',
        expect.objectContaining({ method: 'POST' })
      );
      expect(global.alert).toHaveBeenCalledWith('Enseignant affecté avec succès !');
    });
  });
});
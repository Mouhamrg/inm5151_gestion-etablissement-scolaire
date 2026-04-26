import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import AffecterClasse from '../../AffecterClasse';
import '@testing-library/jest-dom';

global.fetch = jest.fn();
global.alert = jest.fn();

const mockEleves = [{ id: 1, nom: 'Doe', prenom: 'John' }];
const mockClasses = [{ id: 1, nom: 'Classe A', niveau: '6e' }];

describe('Composant AffecterClasse', () => {
  beforeEach(() => {
    fetch.mockClear();
    global.alert.mockClear();
    fetch.mockImplementation((url) => {
      if (url.includes('/api/eleves')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockEleves) });
      }
      if (url.includes('/api/classes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockClasses) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
  });

  it('doit afficher les listes déroulantes d\'élèves et de classes', async () => {
    await act(async () => {
      render(<AffecterClasse />);
    });

    expect(screen.getByText('Affecter un élève à une classe')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Doe John')).toBeInTheDocument();
      expect(screen.getByText('Classe A (6e)')).toBeInTheDocument();
    });
  });

  it('doit afficher une alerte si un champ manque à la soumission', async () => {
    await act(async () => {
      render(<AffecterClasse />);
    });

    await waitFor(() => expect(screen.getByText('Doe John')).toBeInTheDocument());

    const btnAffecter = screen.getByText('Affecter');
    await act(async () => {
      fireEvent.click(btnAffecter);
    });

    expect(global.alert).toHaveBeenCalledWith('Veuillez sélectionner un élève et une classe');
  });

  it('doit appeler l\'API et afficher un succès lors de l\'affectation', async () => {
    await act(async () => {
      render(<AffecterClasse />);
    });

    await waitFor(() => expect(screen.getByText('Doe John')).toBeInTheDocument());

    const selectEleve = screen.getAllByRole('combobox')[0];
    const selectClasse = screen.getAllByRole('combobox')[1];

    fireEvent.change(selectEleve, { target: { value: '1' } });
    fireEvent.change(selectClasse, { target: { value: '1' } });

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
        'http://127.0.0.1:5000/api/affectations/eleve',
        expect.objectContaining({ method: 'POST' })
      );
      expect(global.alert).toHaveBeenCalledWith('Élève affecté avec succès !');
    });
  });
});
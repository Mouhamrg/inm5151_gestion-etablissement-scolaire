import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import ModifierClasse from '../../ModifierClasse';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

const mockClasses = [
  { id: 1, nom: 'Classe A', niveau: '6e', annee_scolaire: '2023-2024' },
];

describe('Composant ModifierClasse', () => {
  beforeEach(() => {
    fetch.mockClear();
    fetch.mockImplementation((url) => {
      if (url.includes('/api/classes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockClasses) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
  });

  it('doit afficher la liste des classes', async () => {
    await act(async () => {
      render(<ModifierClasse rafraichir={0} />);
    });

    expect(screen.getByText('Modifier une classe')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Classe A')).toBeInTheDocument();
      expect(screen.getByText('6e')).toBeInTheDocument();
      expect(screen.getByText('2023-2024')).toBeInTheDocument();
    });
  });

  it('doit permettre de modifier une classe', async () => {
    await act(async () => {
      render(<ModifierClasse rafraichir={0} />);
    });

    await waitFor(() => expect(screen.getByText('Classe A')).toBeInTheDocument());

    const btnModifier = screen.getAllByText('Modifier')[0];
    await act(async () => {
      fireEvent.click(btnModifier);
    });

    expect(screen.getByText(/Modifier :/i)).toBeInTheDocument();

    const inputNom = screen.getByLabelText('Nom de la classe');
    fireEvent.change(inputNom, { target: { value: 'Classe B' } });

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Succès' }),
    });

    const btnEnregistrer = screen.getByText('Enregistrer');
    await act(async () => {
      fireEvent.click(btnEnregistrer);
    });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        'http://127.0.0.1:5000/api/classes/1',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ nom: 'Classe B', niveau: '6e', annee_scolaire: '2023-2024' }),
        })
      );
      expect(screen.getByText('Classe modifiée avec succès !')).toBeInTheDocument();
    });
  });

  it('doit afficher une erreur si la modification échoue', async () => {
    await act(async () => {
      render(<ModifierClasse rafraichir={0} />);
    });

    await waitFor(() => expect(screen.getByText('Classe A')).toBeInTheDocument());

    const btnModifier = screen.getAllByText('Modifier')[0];
    await act(async () => {
      fireEvent.click(btnModifier);
    });

    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ erreur: 'Erreur' }),
    });

    const btnEnregistrer = screen.getByText('Enregistrer');
    await act(async () => {
      fireEvent.click(btnEnregistrer);
    });

    await waitFor(() => {
      expect(screen.getByText('Erreur')).toBeInTheDocument();
    });
  });
});
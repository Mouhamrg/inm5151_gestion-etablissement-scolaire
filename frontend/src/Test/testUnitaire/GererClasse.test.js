import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import GererClasse from '../../GererClasse';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

const mockClasses = [
  { id: 1, nom: 'Classe A', niveau: '6e', annee_scolaire: '2023-2024' },
  { id: 2, nom: 'Classe B', niveau: '5e', annee_scolaire: '2023-2024' },
];

describe('Composant GererClasse', () => {
  beforeEach(() => {
    fetch.mockClear();
    fetch.mockResolvedValue({
      ok: true,
      json: async () => mockClasses,
    });
  });

  it('doit afficher la liste des classes', async () => {
    await act(async () => {
      render(<GererClasse rafraichir={0} onToast={jest.fn()} />);
    });

    expect(screen.getByText('Gérer les classes')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Classe A')).toBeInTheDocument();
      expect(screen.getByText('6e')).toBeInTheDocument();
      expect(screen.getByText('Classe B')).toBeInTheDocument();
      expect(screen.getByText('5e')).toBeInTheDocument();
    });
  });


  it('doit permettre de modifier une classe', async () => {
    const mockOnToast = jest.fn();
    await act(async () => {
      render(<GererClasse rafraichir={0} onToast={mockOnToast} />);
    });

    await waitFor(() => expect(screen.getByText('Classe A')).toBeInTheDocument());

    const btnModifier = screen.getAllByText('Modifier')[0];
    await act(async () => {
      fireEvent.click(btnModifier);
    });

    const inputNom = screen.getByDisplayValue('Classe A');
    fireEvent.change(inputNom, { target: { value: 'Classe A Modifiee' } });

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
          body: JSON.stringify({ nom: 'Classe A Modifiee', niveau: '6e', annee_scolaire: '2023-2024' }),
        })
      );
      expect(mockOnToast).toHaveBeenCalledWith('Classe modifiée avec succès !');
    });
  });

  it('doit permettre de supprimer une classe', async () => {
    const mockOnToast = jest.fn();
    await act(async () => {
      render(<GererClasse rafraichir={0} onToast={mockOnToast} />);
    });

    await waitFor(() => expect(screen.getByText('Classe A')).toBeInTheDocument());

    const btnSupprimer = screen.getAllByText('Supprimer')[0];
    await act(async () => {
      fireEvent.click(btnSupprimer);
    });

    expect(screen.getByText('Confirmer la suppression ?')).toBeInTheDocument();

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Succès' }),
    });

    const btnConfirmer = screen.getByText('Oui');
    await act(async () => {
      fireEvent.click(btnConfirmer);
    });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        'http://127.0.0.1:5000/api/classes/1',
        expect.objectContaining({ method: 'DELETE' })
      );
      expect(mockOnToast).toHaveBeenCalledWith('Classe supprimée avec succès !');
    });
  });
});
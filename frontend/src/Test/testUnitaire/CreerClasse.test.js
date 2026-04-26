import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import CreerClasse from '../../CreerClasse';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

describe('Composant CreerClasse', () => {
  beforeEach(() => {
    fetch.mockClear();
  });

  it('doit afficher le formulaire de création de classe', async () => {
    await act(async () => {
      render(<CreerClasse />);
    });
    expect(screen.getByText('Créer une classe')).toBeInTheDocument();
    expect(screen.getByLabelText('Nom de la classe')).toBeInTheDocument();
    expect(screen.getByLabelText('Niveau')).toBeInTheDocument();
    expect(screen.getByLabelText('Année scolaire')).toBeInTheDocument();
  });

  it('doit afficher des erreurs si les champs sont vides à la soumission', async () => {
    await act(async () => {
      render(<CreerClasse />);
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Créer la classe' }));
    });

    expect(screen.getByText('Veuillez renseigner le nom de la classe.')).toBeInTheDocument();
    expect(screen.getByText('Veuillez renseigner le niveau.')).toBeInTheDocument();
    expect(screen.getByText('Veuillez renseigner l\'année scolaire.')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('doit effacer les erreurs lors de la saisie', async () => {
    await act(async () => {
      render(<CreerClasse />);
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Créer la classe' }));
    });
    expect(screen.getByText('Veuillez renseigner le nom de la classe.')).toBeInTheDocument();

    await act(async () => {
      fireEvent.change(screen.getByLabelText('Nom de la classe'), { target: { value: 'Classe A' } });
    });
    expect(screen.queryByText('Veuillez renseigner le nom de la classe.')).not.toBeInTheDocument();
  });

  it('doit appeler l\'API et afficher un succès si la création réussit', async () => {
    const mockOnClasseCree = jest.fn();
    await act(async () => {
      render(<CreerClasse onClasseCree={mockOnClasseCree} />);
    });

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Classe créée' }),
    });

    await act(async () => {
      fireEvent.change(screen.getByLabelText('Nom de la classe'), { target: { value: 'Classe A' } });
      fireEvent.change(screen.getByLabelText('Niveau'), { target: { value: '6e' } });
      fireEvent.change(screen.getByLabelText('Année scolaire'), { target: { value: '2023-2024' } });
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Créer la classe' }));
    });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        'http://127.0.0.1:5000/api/classes',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ nom: 'Classe A', niveau: '6e', annee_scolaire: '2023-2024' }),
        })
      );
      expect(screen.getByText('Classe créée avec succès !')).toBeInTheDocument();
      expect(mockOnClasseCree).toHaveBeenCalled();
    });
  });

  it('doit afficher une erreur si l\'API renvoie une erreur', async () => {
    await act(async () => {
      render(<CreerClasse />);
    });

    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ erreur: 'Nom de classe déjà utilisé.' }),
    });

    await act(async () => {
      fireEvent.change(screen.getByLabelText('Nom de la classe'), { target: { value: 'Classe A' } });
      fireEvent.change(screen.getByLabelText('Niveau'), { target: { value: '6e' } });
      fireEvent.change(screen.getByLabelText('Année scolaire'), { target: { value: '2023-2024' } });
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Créer la classe' }));
    });

    await waitFor(() => {
      expect(screen.getByText('Nom de classe déjà utilisé.')).toBeInTheDocument();
    });
  });

  it('doit afficher une erreur générique si le serveur ne répond pas', async () => {
    await act(async () => {
      render(<CreerClasse />);
    });

    fetch.mockRejectedValueOnce(new Error('Network error'));

    await act(async () => {
      fireEvent.change(screen.getByLabelText('Nom de la classe'), { target: { value: 'Classe A' } });
      fireEvent.change(screen.getByLabelText('Niveau'), { target: { value: '6e' } });
      fireEvent.change(screen.getByLabelText('Année scolaire'), { target: { value: '2023-2024' } });
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Créer la classe' }));
    });

    await waitFor(() => {
      expect(screen.getByText('Impossible de contacter le serveur. Vérifiez que le backend est démarré.')).toBeInTheDocument();
    });
  });
});
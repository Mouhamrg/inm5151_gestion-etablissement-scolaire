import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import ModifierUtilisateur from '../../ModifierUtilisateur';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

const mockUsers = [
  { id: 1, identifiant: 'admin@test.com', role: 'admin' },
  { id: 2, identifiant: 'prof@test.com', role: 'enseignant', prenom: 'Jean', nom: 'Prof' },
  { id: 3, identifiant: 'eleve123', role: 'eleve' },
];

describe('Composant ModifierUtilisateur', () => {
  beforeEach(() => {
    fetch.mockClear();
    fetch.mockResolvedValue({
      ok: true,
      json: async () => mockUsers,
    });
  });

  it('doit afficher la liste des utilisateurs à modifier', async () => {
    await act(async () => {
      render(<ModifierUtilisateur utilisateurConnecte={{ user_id: 1 }} />);
    });

    expect(screen.getByText('Modifier un compte utilisateur')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('admin@test.com', { exact: false })).toBeInTheDocument();
      expect(screen.getByText('Jean Prof', { exact: false })).toBeInTheDocument();
      expect(screen.getByText('eleve123', { exact: false })).toBeInTheDocument();
    });
  });

  it('doit permettre d\'ouvrir le formulaire de modification pour un utilisateur', async () => {
    await act(async () => {
      render(<ModifierUtilisateur utilisateurConnecte={{ user_id: 1 }} />);
    });

    await waitFor(() => expect(screen.getByText('Jean Prof', { exact: false })).toBeInTheDocument());

    const btnModifier = screen.getAllByText('Modifier')[0];
    await act(async () => {
      fireEvent.click(btnModifier);
    });

    expect(screen.getByText(/Modifier :/i)).toBeInTheDocument();
    expect(screen.getByDisplayValue('prof@test.com')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Enseignant')).toBeInTheDocument();
  });

  it('doit permettre de soumettre la modification d\'un utilisateur', async () => {
    const mockOnUtilisateurModifie = jest.fn();
    await act(async () => {
      render(<ModifierUtilisateur utilisateurConnecte={{ user_id: 1 }} onUtilisateurModifie={mockOnUtilisateurModifie} />);
    });

    await waitFor(() => expect(screen.getByText('Jean Prof', { exact: false })).toBeInTheDocument());

    const btnModifier = screen.getAllByText('Modifier')[0];
    await act(async () => {
      fireEvent.click(btnModifier);
    });

    const inputIdentifiant = screen.getByDisplayValue('prof@test.com');
    await act(async () => {
      fireEvent.change(inputIdentifiant, { target: { value: 'nouveauprof@test.com' } });
    });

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
        'http://127.0.0.1:5000/api/users/2',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ identifiant: 'nouveauprof@test.com', role: 'enseignant' }),
        })
      );
      expect(screen.getByText('Utilisateur modifié avec succès !')).toBeInTheDocument();
      expect(mockOnUtilisateurModifie).toHaveBeenCalled();
    });
  });

  it('doit afficher une erreur si la modification échoue', async () => {
    await act(async () => {
      render(<ModifierUtilisateur utilisateurConnecte={{ user_id: 1 }} />);
    });

    await waitFor(() => expect(screen.getByText('Jean Prof', { exact: false })).toBeInTheDocument());

    const btnModifier = screen.getAllByText('Modifier')[0];
    await act(async () => {
      fireEvent.click(btnModifier);
    });

    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ erreur: 'Identifiant déjà pris.' }),
    });

    const btnEnregistrer = screen.getByText('Enregistrer');
    await act(async () => {
      fireEvent.click(btnEnregistrer);
    });

    await waitFor(() => {
      expect(screen.getByText('Identifiant déjà pris.')).toBeInTheDocument();
    });
  });

  it('doit annuler la modification', async () => {
    await act(async () => {
      render(<ModifierUtilisateur utilisateurConnecte={{ user_id: 1 }} />);
    });

    await waitFor(() => expect(screen.getByText('Jean Prof', { exact: false })).toBeInTheDocument());

    const btnModifier = screen.getAllByText('Modifier')[0];
    await act(async () => {
      fireEvent.click(btnModifier);
    });

    expect(screen.getByText(/Modifier :/i)).toBeInTheDocument();

    const btnAnnuler = screen.getByText('Annuler');
    await act(async () => {
      fireEvent.click(btnAnnuler);
    });

    expect(screen.queryByText(/Modifier :/i)).not.toBeInTheDocument();
  });
});
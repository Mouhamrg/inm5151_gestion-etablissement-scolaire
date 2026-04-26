import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import GererUtilisateur from '../../GererUtilisateur';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

const mockUsers = [
  { id: 1, identifiant: 'admin@test.com', role: 'admin' },
  { id: 2, identifiant: 'prof@test.com', role: 'enseignant', prenom: 'Jean', nom: 'Prof' },
  { id: 3, identifiant: 'eleve123', role: 'eleve' },
];

describe('Composant GererUtilisateur', () => {
  beforeEach(() => {
    fetch.mockClear();
    // Utilisation d'une implémentation robuste pour éviter les problèmes de timing des promesses
    fetch.mockImplementation(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockUsers),
        })
    );
  });

  it('doit afficher la liste des utilisateurs', async () => {
    await act(async () => {
      render(<GererUtilisateur utilisateurConnecte={{ user_id: 1 }} />);
    });

    expect(screen.getByText('Gérer les comptes utilisateurs')).toBeInTheDocument();

    const inputRecherche = screen.getByPlaceholderText('Rechercher par nom...');

    // Le composant n'affiche la liste QUE si on tape dans la barre de recherche.
    // On doit donc chercher chaque utilisateur séparément.

    // 1. Chercher l'admin
    await act(async () => { fireEvent.change(inputRecherche, { target: { value: 'admin' } }); });
    await waitFor(() => expect(screen.getByText('admin@test.com', { exact: false })).toBeInTheDocument());

    // 2. Chercher le prof
    await act(async () => { fireEvent.change(inputRecherche, { target: { value: 'Jean' } }); });
    await waitFor(() => expect(screen.getByText('Jean Prof', { exact: false })).toBeInTheDocument());

    // 3. Chercher l'élève
    await act(async () => { fireEvent.change(inputRecherche, { target: { value: 'eleve' } }); });
    await waitFor(() => expect(screen.getByText('eleve123', { exact: false })).toBeInTheDocument());
  });

  it('doit filtrer les utilisateurs par rôle', async () => {
    await act(async () => {
      render(<GererUtilisateur utilisateurConnecte={{ user_id: 1 }} />);
    });

    const inputRecherche = screen.getByPlaceholderText('Rechercher par nom...');
    await act(async () => { fireEvent.change(inputRecherche, { target: { value: 'Jean' } }); });

    await waitFor(() => expect(screen.getByText('Jean Prof', { exact: false })).toBeInTheDocument());

    const selectRole = screen.getByRole('combobox');
    await act(async () => {
      // Filtrer pour ne voir que les élèves
      fireEvent.change(selectRole, { target: { value: 'eleve' } });
    });

    await waitFor(() => {
      expect(screen.queryByText('Jean Prof', { exact: false })).not.toBeInTheDocument();
      expect(screen.getByText('Utilisateur inexistant.')).toBeInTheDocument();
    });
  });

  it('doit filtrer les utilisateurs par recherche', async () => {
    await act(async () => {
      render(<GererUtilisateur utilisateurConnecte={{ user_id: 1 }} />);
    });

    const inputRecherche = screen.getByPlaceholderText('Rechercher par nom...');
    await act(async () => { fireEvent.change(inputRecherche, { target: { value: 'eleve' } }); });

    await waitFor(() => {
      expect(screen.getByText('eleve123', { exact: false })).toBeInTheDocument();
      expect(screen.queryByText('Jean Prof', { exact: false })).not.toBeInTheDocument();
    });
  });

  it('doit afficher un message si aucun utilisateur n\'est trouvé via recherche', async () => {
    await act(async () => {
      render(<GererUtilisateur utilisateurConnecte={{ user_id: 1 }} />);
    });

    const inputRecherche = screen.getByPlaceholderText('Rechercher par nom...');
    await act(async () => { fireEvent.change(inputRecherche, { target: { value: 'Inexistant' } }); });

    await waitFor(() => {
      expect(screen.getByText('Utilisateur inexistant.')).toBeInTheDocument();
    });
  });

  it('doit permettre de modifier un utilisateur', async () => {
    const mockOnToast = jest.fn();
    await act(async () => {
      render(<GererUtilisateur utilisateurConnecte={{ user_id: 1 }} onToast={mockOnToast} />);
    });

    const inputRecherche = screen.getByPlaceholderText('Rechercher par nom...');
    await act(async () => { fireEvent.change(inputRecherche, { target: { value: 'Jean' } }); });
    await waitFor(() => expect(screen.getByText('Jean Prof', { exact: false })).toBeInTheDocument());

    const btnModifier = screen.getAllByText('Modifier')[0];
    await act(async () => { fireEvent.click(btnModifier); });

    const inputIdentifiant = screen.getByDisplayValue('prof@test.com');
    await act(async () => { fireEvent.change(inputIdentifiant, { target: { value: 'newprof@test.com' } }); });

    fetch.mockImplementationOnce(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ message: 'Succès' }) }));

    const btnEnregistrer = screen.getByText('Enregistrer');
    await act(async () => { fireEvent.click(btnEnregistrer); });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
          'http://127.0.0.1:5000/api/users/2',
          expect.objectContaining({
            method: 'PUT',
            body: JSON.stringify({ identifiant: 'newprof@test.com', role: 'enseignant' }),
          })
      );
      expect(mockOnToast).toHaveBeenCalledWith('Utilisateur modifié avec succès !');
    });
  });

  it('doit permettre de supprimer un utilisateur', async () => {
    const mockOnToast = jest.fn();
    await act(async () => {
      render(<GererUtilisateur utilisateurConnecte={{ user_id: 1 }} onToast={mockOnToast} />);
    });

    const inputRecherche = screen.getByPlaceholderText('Rechercher par nom...');
    await act(async () => { fireEvent.change(inputRecherche, { target: { value: 'Jean' } }); });
    await waitFor(() => expect(screen.getByText('Jean Prof', { exact: false })).toBeInTheDocument());

    const btnSupprimer = screen.getAllByText('Supprimer')[0];
    await act(async () => { fireEvent.click(btnSupprimer); });

    expect(screen.getByText('Confirmer la suppression ?')).toBeInTheDocument();

    fetch.mockImplementationOnce(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ message: 'Succès' }) }));

    const btnConfirmer = screen.getByText('Oui');
    await act(async () => { fireEvent.click(btnConfirmer); });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
          'http://127.0.0.1:5000/api/users/2',
          expect.objectContaining({ method: 'DELETE' })
      );
      expect(mockOnToast).toHaveBeenCalledWith('Utilisateur supprimé avec succès !');
    });
  });
});
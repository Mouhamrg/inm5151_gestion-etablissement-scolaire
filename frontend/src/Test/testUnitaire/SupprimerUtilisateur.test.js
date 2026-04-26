import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import React from 'react';
import SupprimerUtilisateur from '../../SupprimerUtilisateur';

global.fetch = jest.fn();

describe('Composant Supprimer Utilisateur', () => {
    const fauxUtilisateurs = [
        { id: 1, identifiant: 'admin@uqam.ca', role: 'admin' },
        { id: 2, identifiant: 'prof@uqam.ca', role: 'enseignant' }
    ];

    const mockUtilisateurConnecte = {
        user_id: 1,
        email: 'admin@uqam.ca',
        role: 'admin'
    };

    beforeEach(() => {
        fetch.mockClear();
        fetch.mockImplementation(() =>
            Promise.resolve({
                ok: true,
                json: () => Promise.resolve(fauxUtilisateurs),
            })
        );
    });

    // --- TEST 1: Chargement initial ---
    it('doit charger et afficher la liste des utilisateurs au démarrage', async () => {
        await act(async () => {
            render(<SupprimerUtilisateur utilisateurConnecte={mockUtilisateurConnecte} />);
        });

        expect(await screen.findByText('admin@uqam.ca')).toBeInTheDocument();
        expect(screen.getByText('prof@uqam.ca')).toBeInTheDocument();

        // L'admin ne doit avoir qu'UN SEUL bouton (celui du prof)
        const boutons = screen.getAllByRole('button', { name: /Supprimer/i });
        expect(boutons).toHaveLength(1);

        expect(screen.getByText('vous')).toBeInTheDocument();
    });

    // --- TEST 2: Annulation de la suppression ---
    it('ne doit rien faire si l\'administrateur clique sur Non', async () => {
        await act(async () => {
            render(<SupprimerUtilisateur utilisateurConnecte={mockUtilisateurConnecte} />);
        });

        const boutonSupprimer = await screen.findAllByRole('button', { name: /Supprimer/i });
        await act(async () => {
            fireEvent.click(boutonSupprimer[0]);
        });

        // On vérifie que l'interface de confirmation apparaît
        expect(screen.getByText('Confirmer la suppression ?')).toBeInTheDocument();

        const btnNon = screen.getByRole('button', { name: 'Non' });
        await act(async () => {
            fireEvent.click(btnNon);
        });

        // La confirmation disparait et aucun DELETE n'a été appelé
        expect(screen.queryByText('Confirmer la suppression ?')).not.toBeInTheDocument();
        expect(fetch).toHaveBeenCalledTimes(1); // Uniquement le GET initial
    });

    // --- TEST 3: Suppression réussie ---
    it('doit appeler l\'API de suppression, afficher un succès et recharger la liste', async () => {
        let appelCount = 0;
        fetch.mockImplementation((url, options) => {
            appelCount++;
            if (appelCount === 1) { // GET initial
                return Promise.resolve({ ok: true, json: () => Promise.resolve(fauxUtilisateurs) });
            }
            if (options && options.method === 'DELETE') { // DELETE action
                return Promise.resolve({ ok: true, json: () => Promise.resolve({ message: 'Succès' }) });
            }
            // Rechargement GET après suppression
            return Promise.resolve({ ok: true, json: () => Promise.resolve([fauxUtilisateurs[0]]) });
        });

        await act(async () => {
            render(<SupprimerUtilisateur utilisateurConnecte={mockUtilisateurConnecte} />);
        });

        // 1. On clique sur le bouton "Supprimer"
        const boutonSupprimer = await screen.findAllByRole('button', { name: /Supprimer/i });
        await act(async () => {
            fireEvent.click(boutonSupprimer[0]);
        });

        // 2. On clique sur le bouton "Oui" dans la div de confirmation
        const btnOui = screen.getByRole('button', { name: 'Oui' });
        await act(async () => {
            fireEvent.click(btnOui);
        });

        await waitFor(() => {
            expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:5000/api/users/2', { method: 'DELETE' });
            // On vérifie que le message s'affiche dans le composant (et non dans window.alert)
            expect(screen.getByText('Utilisateur supprimé avec succès !')).toBeInTheDocument();
        });

        // 3 appels : 1 chargement, 1 delete, 1 rechargement
        expect(fetch).toHaveBeenCalledTimes(3);
    });

    // --- TEST 4: Échec de la suppression ---
    it('doit afficher l\'erreur du backend si la suppression échoue', async () => {
        fetch.mockImplementation((url, options) => {
            if (options && options.method === 'DELETE') {
                return Promise.resolve({
                    ok: false,
                    json: () => Promise.resolve({ erreur: 'Impossible de supprimer cet utilisateur' })
                });
            }
            return Promise.resolve({ ok: true, json: () => Promise.resolve(fauxUtilisateurs) });
        });

        await act(async () => {
            render(<SupprimerUtilisateur utilisateurConnecte={mockUtilisateurConnecte} />);
        });

        const boutonSupprimer = await screen.findAllByRole('button', { name: /Supprimer/i });
        await act(async () => {
            fireEvent.click(boutonSupprimer[0]);
        });

        const btnOui = screen.getByRole('button', { name: 'Oui' });
        await act(async () => {
            fireEvent.click(btnOui);
        });

        await waitFor(() => {
            // Le message d'erreur doit être injecté dans le DOM
            expect(screen.getByText('Impossible de supprimer cet utilisateur')).toBeInTheDocument();
        });

        expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:5000/api/users/2', { method: 'DELETE' });
    });

    // --- TEST 5: Vérifier que l'admin ne peut pas se supprimer lui-même ---
    it('ne doit pas afficher de bouton Supprimer pour l\'utilisateur connecté', async () => {
        await act(async () => {
            render(<SupprimerUtilisateur utilisateurConnecte={mockUtilisateurConnecte} />);
        });

        await screen.findByText('admin@uqam.ca');

        const ligneAdmin = screen.getByText('vous').closest('div.ligne-utilisateur');
        expect(ligneAdmin).not.toContainHTML('Supprimer');
    });
});
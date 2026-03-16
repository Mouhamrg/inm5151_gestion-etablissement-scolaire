import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import SupprimerUtilisateur from '../../SupprimerUtilisateur';

// Mock des fonctions globales
global.fetch = jest.fn();
global.confirm = jest.fn();
global.alert = jest.fn();

// Mock de console.error pour éviter la pollution
jest.spyOn(console, 'error').mockImplementation(() => {});

describe('Composant Supprimer Utilisateur', () => {
    const fauxUtilisateurs = [
        { id: 1, identifiant: 'admin@uqam.ca', role: 'admin' },
        { id: 2, identifiant: 'prof@uqam.ca', role: 'enseignant' }
    ];

    // Mock de l'utilisateur connecté (admin)
    const mockUtilisateurConnecte = {
        user_id: 1,
        email: 'admin@uqam.ca',
        role: 'admin'
    };

    beforeEach(() => {
        jest.clearAllMocks();

        // Mock par défaut pour la récupération de la liste
        global.fetch.mockImplementation(() =>
            Promise.resolve({
                ok: true,
                json: () => Promise.resolve(fauxUtilisateurs),
            })
        );
    });

    // --- TEST 1: Chargement initial ---
    it('doit charger et afficher la liste des utilisateurs au démarrage', async () => {
        render(<SupprimerUtilisateur utilisateurConnecte={mockUtilisateurConnecte} />);
        
        // Vérifier que les emails sont affichés
        expect(await screen.findByText('admin@uqam.ca')).toBeInTheDocument();
        expect(screen.getByText('prof@uqam.ca')).toBeInTheDocument();

        // L'utilisateur connecté (admin) n'a PAS de bouton Supprimer
        // Donc on ne doit avoir qu'UN SEUL bouton (pour prof@uqam.ca)
        const boutons = screen.getAllByRole('button', { name: /Supprimer/i });
        expect(boutons).toHaveLength(1);
        
        // Vérifier que le badge "vous" est présent pour l'admin
        expect(screen.getByText('vous')).toBeInTheDocument();
    });

    // --- TEST 2: Annulation de la suppression ---
    it('ne doit rien faire si l\'administrateur annule la boîte de dialogue', async () => {
        // Simuler l'annulation dans la boîte de confirmation
        global.confirm.mockReturnValueOnce(false);
        
        render(<SupprimerUtilisateur utilisateurConnecte={mockUtilisateurConnecte} />);
        
        // Cliquer sur le bouton Supprimer (pour prof@uqam.ca)
        const boutonSupprimer = await screen.findAllByRole('button', { name: /Supprimer/i });
        fireEvent.click(boutonSupprimer[0]);
        
        // Vérifier que confirm a été appelé
        expect(global.confirm).toHaveBeenCalledWith('Êtes-vous sûr de vouloir supprimer cet utilisateur ?');
        
        // Vérifier que fetch n'a PAS été appelé avec DELETE
        expect(fetch).not.toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ method: 'DELETE' })
        );
    });

    // --- TEST 3: Suppression réussie ---
    it('doit appeler l\'API de suppression, afficher une alerte et recharger la liste', async () => {
        // Mock pour gérer les appels API
        let appelCount = 0;
        global.fetch.mockImplementation((url, options) => {
            appelCount++;
            
            // Premier appel = chargement de la liste
            if (appelCount === 1) {
                return Promise.resolve({ 
                    ok: true, 
                    json: () => Promise.resolve(fauxUtilisateurs) 
                });
            }
            
            // Deuxième appel = suppression (DELETE)
            if (options && options.method === 'DELETE') {
                return Promise.resolve({ 
                    ok: true, 
                    json: () => Promise.resolve({ message: 'Succès' }) 
                });
            }
            
            // Appels suivants = rechargement de la liste après suppression
            return Promise.resolve({ 
                ok: true, 
                json: () => Promise.resolve([fauxUtilisateurs[0]]) // Retourne seulement l'admin
            });
        });
        
        // Simuler la confirmation
        global.confirm.mockReturnValueOnce(true);

        render(<SupprimerUtilisateur utilisateurConnecte={mockUtilisateurConnecte} />);

        // Attendre que les boutons apparaissent et cliquer sur le premier (prof)
        const boutons = await screen.findAllByRole('button', { name: /Supprimer/i });
        fireEvent.click(boutons[0]);

        // Vérifier les appels
        await waitFor(() => {
            // L'utilisateur supprimé est prof@uqam.ca (ID 2)
            expect(fetch).toHaveBeenCalledWith(
                'http://127.0.0.1:5000/api/users/2', 
                { method: 'DELETE' }
            );
            expect(global.alert).toHaveBeenCalledWith('Utilisateur supprimé avec succès !');
        });
        
        // Vérifier que la liste a été rechargée (fetch appelé 3 fois: chargement, delete, rechargement)
        expect(fetch).toHaveBeenCalledTimes(3);
    });

    // --- TEST 4: Échec de la suppression ---
    it('doit afficher l\'erreur du backend si la suppression échoue', async () => {
        let appelCount = 0;
        
        // Mock pour simuler un échec de suppression
        global.fetch.mockImplementation((url, options) => {
            appelCount++;
            
            // Premier appel = chargement de la liste
            if (appelCount === 1) {
                return Promise.resolve({ 
                    ok: true, 
                    json: () => Promise.resolve(fauxUtilisateurs) 
                });
            }
            
            // Deuxième appel = suppression qui échoue
            if (options && options.method === 'DELETE') {
                return Promise.resolve({
                    ok: false,
                    json: () => Promise.resolve({ 
                        erreur: 'Impossible de supprimer cet utilisateur' 
                    })
                });
            }
            
            // Ne devrait pas arriver
            return Promise.resolve({ 
                ok: true, 
                json: () => Promise.resolve(fauxUtilisateurs) 
            });
        });

        global.confirm.mockReturnValueOnce(true);

        render(<SupprimerUtilisateur utilisateurConnecte={mockUtilisateurConnecte} />);

        // Attendre et cliquer sur le bouton (prof@uqam.ca)
        const boutons = await screen.findAllByRole('button', { name: /Supprimer/i });
        fireEvent.click(boutons[0]);

        // Vérifier que l'alerte d'erreur s'affiche
        await waitFor(() => {
            expect(global.alert).toHaveBeenCalledWith('Impossible de supprimer cet utilisateur');
        });
        
        // Vérifier que l'appel DELETE a été fait pour le bon utilisateur
        expect(fetch).toHaveBeenCalledWith(
            'http://127.0.0.1:5000/api/users/2', 
            { method: 'DELETE' }
        );
        
        // Vérifier que la liste n'a PAS été rechargée (pas de 3ème appel)
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    // --- TEST 5 (optionnel): Vérifier que l'admin ne peut pas se supprimer lui-même ---
    it('ne doit pas afficher de bouton Supprimer pour l\'utilisateur connecté', async () => {
        render(<SupprimerUtilisateur utilisateurConnecte={mockUtilisateurConnecte} />);
        
        // Attendre que la liste charge
        await screen.findByText('admin@uqam.ca');
        
        // Vérifier que l'admin n'a pas de bouton
        const lignesUtilisateur = screen.getAllByRole('listitem');
        
        // Trouver la ligne de l'admin (contient le badge "vous")
        const ligneAdmin = screen.getByText('vous').closest('li');
        expect(ligneAdmin).not.toContainHTML('button');
        
        // Vérifier que prof a bien un bouton
        const boutons = screen.getAllByRole('button', { name: /Supprimer/i });
        expect(boutons).toHaveLength(1);
    });
});
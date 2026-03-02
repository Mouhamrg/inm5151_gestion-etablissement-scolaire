import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import SupprimerUtilisateur from '../../SupprimerUtilisateur';

global.fetch = jest.fn();
global.confirm = jest.fn();
global.alert = jest.fn();

jest.spyOn(console, 'error').mockImplementation(() => {});
describe('Composant Supprimer Utilisateur', () => {
    const fauxUtilisateurs = [
        {id: 1, identifiant: 'admin@uqam.ca', role: 'admin'},
        {id: 2, identifiant: 'prof@uqam.ca', role: 'enseignant'}
    ];

    beforeEach(() => {
        jest.clearAllMocks();

        global.fetch.mockImplementation(() =>
            Promise.resolve({
                ok: true,
                json: () => Promise.resolve(fauxUtilisateurs),
            })
        );
    })

    //--- TEST 1: Chargement initial ---
    it('doit charger et afficher la liste des utilisateurs au démarrage', async () => {

        render(<SupprimerUtilisateur />);
        expect(await screen.findByText('admin@uqam.ca')).toBeInTheDocument();
        expect(screen.getByText('prof@uqam.ca')).toBeInTheDocument();

        expect(screen.getAllByRole('button', { name: /Supprimer/i })).toHaveLength(2);
    });

    //--- Test 2: Annulation ---
    it('ne doit rien faire si l\'administreur annule la boîte de dialogue', async () => {

        //acte de cliquer annuler
        global.confirm.mockReturnValueOnce(false);
        render(<SupprimerUtilisateur />);
        const boutonSupprimer = await screen.findAllByRole('button', { name: /Supprimer/i });
        fireEvent.click(boutonSupprimer[0]);
        expect(global.confirm).toHaveBeenCalledWith('Êtes-vous sûr de vouloir supprimer cet utilisateur ?');
        expect(fetch).not.toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ method: 'DELETE' })
        );
    });


    //--- Test 3 : Suppression réussie ---
    it('doit appeler l\'API de suppression, afficher une alerte et recharger la liste', async () => {
        // le mock lit la requête
        global.fetch.mockImplementation((url, options) => {
            // Si c'est une requête de DELETE
            if (options && options.method === 'DELETE') {
                return Promise.resolve({ ok: true, json: () => Promise.resolve({ message: 'Succès' }) });
            }

            return Promise.resolve({ ok: true, json: () => Promise.resolve(fauxUtilisateurs) });
        });
        // L'utilisateur clique sur OK
        global.confirm.mockReturnValueOnce(true);

        render(<SupprimerUtilisateur />);

        const boutons = await screen.findAllByRole('button', { name: /Supprimer/i });
        fireEvent.click(boutons[0]);

        await waitFor(() => {

            expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:5000/api/users/1', { method: 'DELETE' });
            expect(global.alert).toHaveBeenCalledWith('Utilisateur supprimé avec succès !');
        });
    });

    // --- TEST 4 ---
    it('doit afficher l\'erreur du backend si la suppression échoue', async () => {
        global.fetch.mockImplementation((url, options) => {
            if (options && options.method === 'DELETE') {
                // On simule un échec serveur
                return Promise.resolve({
                    ok: false,
                    json: () => Promise.resolve({ erreur: 'Impossible de supprimer cet utilisateur' })
                });
            }
            return Promise.resolve({ ok: true, json: () => Promise.resolve(fauxUtilisateurs) });
        });

        global.confirm.mockReturnValueOnce(true);

        render(<SupprimerUtilisateur />);

        const boutons = await screen.findAllByRole('button', { name: /Supprimer/i });
        fireEvent.click(boutons[0]);

        await waitFor(() => {
            expect(global.alert).toHaveBeenCalledWith('Impossible de supprimer cet utilisateur');
        });
    });
});




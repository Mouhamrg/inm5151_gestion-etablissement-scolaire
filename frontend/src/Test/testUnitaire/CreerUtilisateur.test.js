import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CreerUtilisateur from '../../CreerUtilisateur';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

describe('Composant CreerUtilisateur', () => {
    beforeEach(() => {
        fetch.mockClear();
    });

    //---- 1. Tests d'affichage et de dynamisme ---
    it('doit afficher le formulaire avec le champ identifiant désactivé au départ', () => {
        render(<CreerUtilisateur />);
        expect(screen.getByText('Créer un compte utilisateur')).toBeInTheDocument();

        const inputIdentifiant =screen.getByLabelText(/Adresse courriel/i);
        expect(inputIdentifiant).toBeDisabled();

        const bouton = screen.getByRole('button', { name: /Créer le compte/i });
        expect(bouton).toBeDisabled();
    });

    it('doit changer le label et activer le champ quand on sélectionne Élève', () => {
        render(<CreerUtilisateur />);


        const selectRole = screen.getByLabelText(/Rôle/i);
        fireEvent.change(selectRole, { target: { value: 'eleve' } });


        const inputIdentifiant = screen.getByLabelText(/Code permanent/i);
        expect(inputIdentifiant).not.toBeDisabled();
        expect(inputIdentifiant.placeholder).toBe('ex: ABCD12345678');
    });

    // --- 2. TESTS DE VALIDATION CÔTÉ CLIENT ---
    it('doit afficher une erreur si l\'identifiant est vide à la soumission', () => {
        render(<CreerUtilisateur />);


        fireEvent.change(screen.getByLabelText(/Rôle/i), { target: { value: 'enseignant' } });

        fireEvent.click(screen.getByRole('button', { name: /Créer le compte/i }));

        expect(screen.getByText('Veuillez renseigner ce champ.')).toBeInTheDocument();
        expect(fetch).not.toHaveBeenCalled();
    });

    it('doit exiger un courriel valide pour un enseignant (ou admin/parent)', () => {
        render(<CreerUtilisateur />);

        fireEvent.change(screen.getByLabelText(/Rôle/i), { target: { value: 'enseignant' } });
        fireEvent.change(screen.getByLabelText(/Adresse courriel/i), { target: { value: 'mauvais-email' } });
        fireEvent.click(screen.getByRole('button', { name: /Créer le compte/i }));

        expect(screen.getByText('Veuillez entrer une adresse courriel valide.')).toBeInTheDocument();
        expect(fetch).not.toHaveBeenCalled();
    });

    it('NE DOIT PAS exiger un courriel valide pour un élève (Code permanent)', async () => {
        render(<CreerUtilisateur />);

        fireEvent.change(screen.getByLabelText(/Rôle/i), { target: { value: 'eleve' } });
        // On entre un code permanent (qui n'a pas de @)
        fireEvent.change(screen.getByLabelText(/Code permanent/i), { target: { value: 'ABCD12345678' } });

        // On simule une réponse API pour éviter le crash du test
        fetch.mockResolvedValueOnce({ ok: true, json: async () => ({mot_de_passe_temporaire: "123"}) });

        fireEvent.click(screen.getByRole('button', { name: /Créer le compte/i }));

        // On englobe les vérifications dans un waitFor pour laisser le temps au fetch de finir proprement
        await waitFor(() => {
            expect(screen.queryByText('Veuillez entrer une adresse courriel valide.')).not.toBeInTheDocument();
            expect(fetch).toHaveBeenCalledTimes(1);
        });
    });

    // --- 3. TESTS D'APPEL API ---
    it('doit afficher le mot de passe temporaire en cas de succès', async () => {
        // On prépare la réponse du backend Python
        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                message: "Compte créé",
                mot_de_passe_temporaire: "Xk9#mP2"
            }),
        });

        render(<CreerUtilisateur />);

        fireEvent.change(screen.getByLabelText(/Rôle/i), { target: { value: 'parent' } });
        fireEvent.change(screen.getByLabelText(/Adresse courriel/i), { target: { value: 'parent@test.com' } });
        fireEvent.click(screen.getByRole('button', { name: /Créer le compte/i }));

        await waitFor(() => {
            // Vérification des données envoyées au serveur
            expect(fetch).toHaveBeenCalledWith(
                'http://127.0.0.1:5000/api/users',
                expect.objectContaining({
                    method: 'POST',
                    body: JSON.stringify({ identifiant: 'parent@test.com', role: 'parent' })
                })
            );

            // Vérification de l'affichage du succès et du mot de passe
            expect(screen.getByText(/Compte créé avec succès !/i)).toBeInTheDocument();
            expect(screen.getByText('Xk9#mP2')).toBeInTheDocument(); // Le mot de passe temporaire
        });
    });

    it('doit afficher l\'erreur du serveur si la création échoue', async () => {
        fetch.mockResolvedValueOnce({
            ok: false,
            json: async () => ({ erreur: "Cet identifiant existe déjà." }),
        });

        render(<CreerUtilisateur />);

        fireEvent.change(screen.getByLabelText(/Rôle/i), { target: { value: 'admin' } });
        fireEvent.change(screen.getByLabelText(/Adresse courriel/i), { target: { value: 'admin@test.com' } });
        fireEvent.click(screen.getByRole('button', { name: /Créer le compte/i }));

        await waitFor(() => {
            expect(screen.getByText('Cet identifiant existe déjà.')).toBeInTheDocument();
            expect(screen.queryByText(/Compte créé avec succès !/i)).not.toBeInTheDocument();
        });
    });


});

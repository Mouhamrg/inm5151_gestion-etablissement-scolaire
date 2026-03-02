import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ChangerMotDePasse from '../../ChangerMotDePasse';
import '@testing-library/jest-dom';

//fetch globalement pour éviter de vrais appels réseau
global.fetch = jest.fn();

describe('Composant ChangerMotDePasse', () => {
    const mockOnChangementReussi = jest.fn();
    const testUserId = "123"; // Un faux ID utilisateur pour nos tests

    beforeEach(() => {
        // Réinitialisation des mocks avant chaque test
        mockOnChangementReussi.mockClear();
        fetch.mockClear();
    });

    // --- 1. TESTS D'AFFICHAGE ---
    it('doit afficher le formulaire correctement', () => {
        render(<ChangerMotDePasse userId={testUserId} onChangementReussi={mockOnChangementReussi} />);

        expect(screen.getByText('Première connexion')).toBeInTheDocument();
        expect(screen.getByLabelText(/Nouveau mot de passe/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/Confirmer le mot de passe/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Confirmer le mot de passe/i })).toBeInTheDocument();
    });

    // --- 2. TESTS DE VALIDATION CÔTÉ CLIENT ---
    it('doit afficher une erreur si le mot de passe fait moins de 6 caractères', () => {
        render(<ChangerMotDePasse userId={testUserId} onChangementReussi={mockOnChangementReussi} />);

        fireEvent.change(screen.getByLabelText(/Nouveau mot de passe/i), { target: { value: '12345' } });
        fireEvent.change(screen.getByLabelText(/Confirmer le mot de passe/i), { target: { value: '12345' } });
        fireEvent.click(screen.getByRole('button'));

        expect(screen.getByText('Le mot de passe doit contenir au moins 6 caractères.')).toBeInTheDocument();
        expect(fetch).not.toHaveBeenCalled(); // L'API ne doit pas être appelée
    });

    it('doit afficher une erreur si les mots de passe ne correspondent pas', () => {
        render(<ChangerMotDePasse userId={testUserId} onChangementReussi={mockOnChangementReussi} />);

        fireEvent.change(screen.getByLabelText(/Nouveau mot de passe/i), { target: { value: 'azerty123' } });
        fireEvent.change(screen.getByLabelText(/Confirmer le mot de passe/i), { target: { value: 'azerty456' } });
        fireEvent.click(screen.getByRole('button'));

        expect(screen.getByText('Les mots de passe ne correspondent pas.')).toBeInTheDocument();
        expect(fetch).not.toHaveBeenCalled();
    });

    // --- 3. TESTS D'APPEL API (Fetch Mock) ---
    it('doit appeler l\'API avec les bonnes données et déclencher onChangementReussi en cas de succès', async () => {
        // On simule une réponse API réussie
        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({ message: 'Mot de passe mis à jour avec succès' }),
        });

        render(<ChangerMotDePasse userId={testUserId} onChangementReussi={mockOnChangementReussi} />);

        fireEvent.change(screen.getByLabelText(/Nouveau mot de passe/i), { target: { value: 'nouveauMdp123!' } });
        fireEvent.change(screen.getByLabelText(/Confirmer le mot de passe/i), { target: { value: 'nouveauMdp123!' } });
        fireEvent.click(screen.getByRole('button'));

        // Vérifier que le bouton passe en mode chargement
        expect(screen.getByRole('button', { name: /Enregistrement.../i })).toBeInTheDocument();

        await waitFor(() => {
            // Vérifier que fetch a été appelé avec la bonne URL et le bon body
            expect(fetch).toHaveBeenCalledTimes(1);
            expect(fetch).toHaveBeenCalledWith(
                `http://127.0.0.1:5000/api/users/${testUserId}/password`,
                expect.objectContaining({
                    method: 'PUT',
                    body: JSON.stringify({ nouveau_mot_de_passe: 'nouveauMdp123!' })
                })
            );

            // Vérifier que la fonction de succès passée en props a bien été appelée
            expect(mockOnChangementReussi).toHaveBeenCalledTimes(1);
        });
    });

    it('doit afficher l\'erreur retournée par le serveur en cas d\'échec de l\'API', async () => {
        // On simule une erreur renvoyée par le backend
        fetch.mockResolvedValueOnce({
            ok: false,
            json: async () => ({ erreur: "Utilisateur introuvable ou action non autorisée" }),
        });

        render(<ChangerMotDePasse userId={testUserId} onChangementReussi={mockOnChangementReussi} />);

        fireEvent.change(screen.getByLabelText(/Nouveau mot de passe/i), { target: { value: 'nouveauMdp123!' } });
        fireEvent.change(screen.getByLabelText(/Confirmer le mot de passe/i), { target: { value: 'nouveauMdp123!' } });
        fireEvent.click(screen.getByRole('button'));

        await waitFor(() => {
            expect(screen.getByText('Utilisateur introuvable ou action non autorisée')).toBeInTheDocument();
            expect(mockOnChangementReussi).not.toHaveBeenCalled();
        });
    });

    it('doit afficher une erreur générique si le serveur est injoignable (catch)', async () => {
        // On simule un crash réseau
        fetch.mockRejectedValueOnce(new Error('Erreur de connexion réseau'));

        render(<ChangerMotDePasse userId={testUserId} onChangementReussi={mockOnChangementReussi} />);

        fireEvent.change(screen.getByLabelText(/Nouveau mot de passe/i), { target: { value: 'nouveauMdp123!' } });
        fireEvent.change(screen.getByLabelText(/Confirmer le mot de passe/i), { target: { value: 'nouveauMdp123!' } });
        fireEvent.click(screen.getByRole('button'));

        await waitFor(() => {
            expect(screen.getByText('Impossible de contacter le serveur.')).toBeInTheDocument();
        });
    });
});
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import GererAffectation from '../../GererAffectation';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

const mockClasses = [
    { id: 1, nom: 'Classe A', niveau: '6e', annee_scolaire: '2023-2024' },
];
const mockEnseignants = [
    { id: 1, nom: 'Prof', prenom: 'Jean' },
];
const mockEleves = [
    { id: 2, nom: 'Petit', prenom: 'Paul', identifiant: 'eleve1' },
    { id: 3, nom: 'Grand', prenom: 'Jacques', identifiant: 'eleve2' },
];

// CORRECTION ICI : Ajout de "eleve_id: 2" pour que le composant puisse construire l'URL de suppression
const mockAffectationsEleves = [
    { id: 10, eleve_id: 2, eleve_nom: 'Paul Petit', classe_nom: 'Classe A' }
];

describe('Composant GererAffectation', () => {
    beforeEach(() => {
        fetch.mockClear();
        fetch.mockImplementation((url) => {
            if (url.includes('/api/classes')) {
                return Promise.resolve({ ok: true, json: () => Promise.resolve(mockClasses) });
            }
            if (url.includes('/api/eleves')) {
                return Promise.resolve({ ok: true, json: () => Promise.resolve(mockEleves) });
            }
            if (url.includes('/api/enseignants')) {
                return Promise.resolve({ ok: true, json: () => Promise.resolve(mockEnseignants) });
            }
            if (url.includes('/api/affectations/eleve')) {
                return Promise.resolve({ ok: true, json: () => Promise.resolve(mockAffectationsEleves) });
            }
            if (url.includes('/api/affectations/enseignant')) {
                return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
            }
            return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
        });
    });

    it('doit afficher la sélection de classe', async () => {
        await act(async () => {
            render(<GererAffectation onToast={jest.fn()} />);
        });

        expect(screen.getByText('Gestion des affectations')).toBeInTheDocument();

        await waitFor(() => {
            expect(screen.getByText('Classe A (6e)')).toBeInTheDocument();
        });
    });

    it('doit afficher les détails des élèves', async () => {
        await act(async () => {
            render(<GererAffectation onToast={jest.fn()} />);
        });

        await waitFor(() => {
            expect(screen.getAllByText(/Paul Petit/i).length).toBeGreaterThan(0);
        });
    });

    it('doit permettre d\'affecter un enseignant', async () => {
        const mockOnToast = jest.fn();
        await act(async () => {
            render(<GererAffectation onToast={mockOnToast} />);
        });

        await waitFor(() => expect(screen.getByText('Classe A (6e)')).toBeInTheDocument());

        const btnOngletEnseignant = screen.getByRole('button', { name: 'Enseignant' });
        await act(async () => {
            fireEvent.click(btnOngletEnseignant);
        });

        await waitFor(() => {
            expect(screen.getByText('Jean Prof')).toBeInTheDocument();
        });

        const selectEnseignant = screen.getAllByRole('combobox')[0];
        fireEvent.change(selectEnseignant, { target: { value: '1' } });

        const selectClasse = screen.getAllByRole('combobox')[1];
        fireEvent.change(selectClasse, { target: { value: '1' } });

        const inputMatiere = screen.getByPlaceholderText('Ex : Mathématiques');
        fireEvent.change(inputMatiere, { target: { value: 'Maths' } });

        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({ message: 'Succès' }),
        });

        const btnAffecter = screen.getByRole('button', { name: 'Affecter' });
        await act(async () => {
            fireEvent.click(btnAffecter);
        });

        await waitFor(() => {
            expect(fetch).toHaveBeenCalledWith(
                'http://127.0.0.1:5000/api/affectations/enseignant',
                expect.objectContaining({ method: 'POST' })
            );
            expect(mockOnToast).toHaveBeenCalledWith('Enseignant affecté avec succès !');
        });
    });

    it('doit permettre de désinscrire un élève', async () => {
        const mockOnToast = jest.fn();
        await act(async () => {
            render(<GererAffectation onToast={mockOnToast} />);
        });

        await waitFor(() => {
            expect(screen.getAllByText(/Paul Petit/i).length).toBeGreaterThan(0);
        });

        const btnRetirer = screen.getByText('Retirer');
        await act(async () => {
            fireEvent.click(btnRetirer);
        });

        expect(screen.getByText('Confirmer le retrait ?')).toBeInTheDocument();

        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({ message: 'Succès' }),
        });

        const btnConfirmer = screen.getByText('Oui');
        await act(async () => {
            fireEvent.click(btnConfirmer);
        });

        await waitFor(() => {
            // CORRECTION ICI : L'URL correspond maintenant à la route générée par le composant
            expect(fetch).toHaveBeenCalledWith(
                'http://127.0.0.1:5000/api/eleves/2/affectations/10',
                expect.objectContaining({ method: 'DELETE' })
            );
            expect(mockOnToast).toHaveBeenCalledWith('Affectation retirée avec succès !');
        });
    });
});
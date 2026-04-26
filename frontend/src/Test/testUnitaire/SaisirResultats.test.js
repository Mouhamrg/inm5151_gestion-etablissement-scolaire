import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import SaisirResultats from '../../SaisirResultats';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

const mockClasses = [
  { id: 1, nom: 'Classe A', niveau: '6e', annee_scolaire: '2023-2024' },
];
const mockEleves = [
  { id: 2, nom: 'Petit', prenom: 'Paul', identifiant: 'eleve1' },
  { id: 3, nom: 'Grand', prenom: 'Jacques', identifiant: 'eleve2' },
];

describe('Composant SaisirResultats', () => {
  beforeEach(() => {
    fetch.mockClear();
    fetch.mockImplementation((url) => {
      if (url.includes('/api/classes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockClasses) });
      }
      if (url.includes('/api/eleves')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockEleves) });
      }
      if (url.includes('/api/resultats')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ message: 'Succès' }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
  });

  it('doit afficher la sélection de classe et d\'élève au chargement', async () => {
    await act(async () => {
      render(<SaisirResultats onToast={jest.fn()} />);
    });

    expect(screen.getByText(/Saisir les résultats/i)).toBeInTheDocument();

    await waitFor(() => {
      // Le composant n'affiche que "Classe A"
      expect(screen.getByText('Classe A')).toBeInTheDocument();
      // Les élèves sont chargés directement au montage
      expect(screen.getByText('Paul Petit')).toBeInTheDocument();
      expect(screen.getByText('Jacques Grand')).toBeInTheDocument();
    });
  });

  it('doit permettre de saisir et sauvegarder les notes', async () => {
    const mockOnToast = jest.fn();
    await act(async () => {
      render(<SaisirResultats onToast={mockOnToast} />);
    });

    await waitFor(() => expect(screen.getByText('Classe A')).toBeInTheDocument());

    const selectClasse = screen.getAllByRole('combobox')[0]; // Premier select: Classe
    await act(async () => {
      fireEvent.change(selectClasse, { target: { value: '1' } });
    });

    const selectEleve = screen.getAllByRole('combobox')[1]; // Deuxième select: Eleve
    await act(async () => {
      fireEvent.change(selectEleve, { target: { value: '2' } });
    });

    const inputNote = screen.getByPlaceholderText(/Ex: 85.5/i);
    await act(async () => {
      fireEvent.change(inputNote, { target: { value: '15' } });
    });

    const btnSauvegarder = screen.getByRole('button', { name: /Enregistrer le résultat/i });
    await act(async () => {
      fireEvent.click(btnSauvegarder);
    });

    await waitFor(() => {
      // On vérifie que la payload envoyée contient bien des entiers/floats et s'appelle "note_finale"
      expect(fetch).toHaveBeenCalledWith(
          'http://127.0.0.1:5000/api/resultats',
          expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({ eleve_id: 2, classe_id: 1, note_finale: 15 })
          })
      );
      expect(mockOnToast).toHaveBeenCalledWith('Résultat enregistré avec succès !');
    });
  });
});
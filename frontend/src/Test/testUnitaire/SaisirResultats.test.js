import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import SaisirResultats from '../../SaisirResultats';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

const mockClasses = [
  { id: 1, nom: 'Classe A', niveau: '6e', annee_scolaire: '2023-2024' },
];

// On crée un mock adapté à ce que l'API /api/affectations/eleve renvoie réellement
const mockAffectations = [
  { classe_id: 1, eleve_id: 2, eleve_nom: 'Paul Petit' },
  { classe_id: 1, eleve_id: 3, eleve_nom: 'Jacques Grand' },
];

describe('Composant SaisirResultats', () => {
  beforeEach(() => {
    fetch.mockClear();
    fetch.mockImplementation((url) => {
      // Mock de la récupération des classes
      if (url.includes('/api/classes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockClasses) });
      }
      // Mock de la récupération des élèves assignés
      if (url.includes('/api/affectations/eleve')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockAffectations) });
      }
      // Mock de l'enregistrement d'une note
      if (url.includes('/api/resultats')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ message: 'Succès' }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
  });

  it('doit afficher la sélection de classe au chargement (les élèves sont cachés initialement)', async () => {
    await act(async () => {
      render(<SaisirResultats onToast={jest.fn()} />);
    });

    expect(screen.getByText(/Saisir les résultats/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Classe A')).toBeInTheDocument();
    });

    // Les élèves ne doivent pas encore être affichés car aucune classe n'est sélectionnée
    expect(screen.queryByText('Paul Petit')).not.toBeInTheDocument();
  });

  it('doit permettre de saisir et sauvegarder les notes après sélection d\'une classe', async () => {
    const mockOnToast = jest.fn();
    await act(async () => {
      render(<SaisirResultats onToast={mockOnToast} />);
    });

    await waitFor(() => expect(screen.getByText('Classe A')).toBeInTheDocument());

    // 1. On sélectionne la classe (ce qui déclenche le chargement des élèves liés)
    const selectClasse = screen.getAllByRole('combobox')[0]; // Premier select: Classe
    await act(async () => {
      fireEvent.change(selectClasse, { target: { value: '1' } });
    });

    // 2. On attend que le composant reçoive et affiche les élèves
    await waitFor(() => {
      expect(screen.getByText('Paul Petit')).toBeInTheDocument();
    });

    // 3. On sélectionne l'élève
    const selectEleve = screen.getAllByRole('combobox')[1]; // Deuxième select: Eleve
    await act(async () => {
      fireEvent.change(selectEleve, { target: { value: '2' } });
    });

    // 4. On saisit la note
    const inputNote = screen.getByPlaceholderText(/Ex: 85.5/i);
    await act(async () => {
      fireEvent.change(inputNote, { target: { value: '15' } });
    });

    // 5. On sauvegarde
    const btnSauvegarder = screen.getByRole('button', { name: /Enregistrer le résultat/i });
    await act(async () => {
      fireEvent.click(btnSauvegarder);
    });

    // 6. On vérifie la requête
    await waitFor(() => {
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
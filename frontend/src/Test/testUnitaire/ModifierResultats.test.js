import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import ModifierResultats from '../../ModifierResultats';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

const mockClasses = [
  { id: 1, nom: 'Classe A', niveau: '6e', annee_scolaire: '2023-2024' },
];

// Adaptation du mock pour correspondre aux variables attendues par le composant
const mockResultats = [
  { id: 10, note_finale: 15, nom_eleve: 'Paul Petit' },
  { id: 11, note_finale: 12, nom_eleve: 'Jacques Grand' },
];

describe('Composant ModifierResultats', () => {
  beforeEach(() => {
    fetch.mockClear();
    // On mock l'alerte du navigateur pour éviter que le test ne plante quand le composant fait appel à alert()
    jest.spyOn(window, 'alert').mockImplementation(() => {});

    fetch.mockImplementation((url) => {
      if (url.includes('/api/classes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockClasses) });
      }
      // La requête ne contient plus la matière
      if (url.includes('/api/resultats?classe_id=1')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockResultats) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
  });

  afterEach(() => {
    window.alert.mockRestore();
  });

  it('doit permettre de rechercher les résultats automatiquement à la sélection d\'une classe', async () => {
    await act(async () => {
      render(<ModifierResultats />);
    });

    // Le composant n'affiche que le nom, pas le niveau
    await waitFor(() => expect(screen.getByText('Classe A')).toBeInTheDocument());

    const selectClasse = screen.getByRole('combobox');
    await act(async () => {
      fireEvent.change(selectClasse, { target: { value: '1' } });
    });

    // Plus besoin de cliquer sur "Rechercher", les résultats se chargent automatiquement
    await waitFor(() => {
      expect(screen.getByText('Paul Petit')).toBeInTheDocument();
      expect(screen.getByDisplayValue('15')).toBeInTheDocument();
    });
  });

  it('doit permettre de modifier une note et sauvegarder', async () => {
    await act(async () => {
      render(<ModifierResultats />);
    });

    await waitFor(() => expect(screen.getByText('Classe A')).toBeInTheDocument());

    const selectClasse = screen.getByRole('combobox');
    await act(async () => {
      fireEvent.change(selectClasse, { target: { value: '1' } });
    });

    await waitFor(() => expect(screen.getByText('Paul Petit')).toBeInTheDocument());

    // Modification de la note
    const inputNotePaul = screen.getAllByRole('spinbutton')[0];
    await act(async () => {
      fireEvent.change(inputNotePaul, { target: { value: '18' } });
    });

    // On prépare la réponse de succès pour la mise à jour
    fetch.mockImplementationOnce(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ message: 'Succès' }) }));

    // Clic sur le bouton Enregistrer de la ligne de Paul Petit
    const btnSauvegarder = screen.getAllByText('Enregistrer')[0];
    await act(async () => {
      fireEvent.click(btnSauvegarder);
    });

    await waitFor(() => {
      // On vérifie que la bonne URL (spécifique à l'ID du résultat "10") est appelée
      expect(fetch).toHaveBeenCalledWith(
          'http://127.0.0.1:5000/api/resultats/10',
          expect.objectContaining({
            method: 'PUT',
            body: JSON.stringify({ note_finale: 18 })
          })
      );
      // On vérifie que le composant affiche bien l'alerte native
      expect(window.alert).toHaveBeenCalledWith('Note mise à jour avec succès !');
    });
  });
});
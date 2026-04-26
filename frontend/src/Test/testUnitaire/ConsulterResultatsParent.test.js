import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import ConsulterResultatsParent from '../../ConsulterResultatsParent';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

// On s'assure que les identifiants correspondent à ce que le composant affiche
const mockEnfants = [
  { id: 1, identifiant: 'eleve1' },
  { id: 2, identifiant: 'eleve2' },
];

// On utilise "note_finale", "id_resultat" et "annee_scolaire" comme dans ton composant
const mockResultatsJohn = [
  {
    id_resultat: 1,
    note_finale: 15,
    classe_nom: 'Classe A',
    annee_scolaire: '2023-2024'
  },
];

describe('Composant ConsulterResultatsParent', () => {
  beforeEach(() => {
    fetch.mockClear();

    fetch.mockImplementation((url) => {
      // 1. Mock de l'API des enfants (le composant appelle /eleves)
      if (url.includes('/eleves')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockEnfants)
        });
      }

      // 2. Mock de l'API des résultats pour l'enfant 1
      if (url.includes('/enfants/1/resultats')) {
        return Promise.resolve({
          ok: true,
          // Le composant s'attend à un objet avec "enfant" et "resultats"
          json: () => Promise.resolve({ enfant: 'John Doe', resultats: mockResultatsJohn })
        });
      }

      // 3. Mock de l'API des résultats pour l'enfant 2 (vide)
      if (url.includes('/enfants/2/resultats')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ enfant: 'Jane Doe', resultats: [] })
        });
      }

      return Promise.reject(new Error('not found'));
    });
  });

  it('doit afficher la sélection d\'enfants pour le parent', async () => {
    await act(async () => {
      render(<ConsulterResultatsParent utilisateur={{ user_id: 10, role: 'parent' }} />);
    });

    expect(screen.getByText(/Mes enfants/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('eleve1')).toBeInTheDocument();
      expect(screen.getByText('eleve2')).toBeInTheDocument();
    });
  });

  it('doit afficher les résultats d\'un enfant sélectionné', async () => {
    await act(async () => {
      render(<ConsulterResultatsParent utilisateur={{ user_id: 10, role: 'parent' }} />);
    });

    await waitFor(() => expect(screen.getByText('eleve1')).toBeInTheDocument());

    await act(async () => {
      fireEvent.click(screen.getByText('eleve1'));
    });

    await waitFor(() => {
      expect(screen.getByText(/Bulletin de John Doe/i)).toBeInTheDocument();
      expect(screen.getByText('Classe A')).toBeInTheDocument();
      expect(screen.getByText('15 %')).toBeInTheDocument();
      expect(screen.getByText('Échec')).toBeInTheDocument(); // Car 15 < 60 dans ta fonction getMention
    });
  });

  it('doit afficher un message si aucun résultat n\'est trouvé pour l\'enfant sélectionné', async () => {
    await act(async () => {
      render(<ConsulterResultatsParent utilisateur={{ user_id: 10, role: 'parent' }} />);
    });

    await waitFor(() => expect(screen.getByText('eleve2')).toBeInTheDocument());

    await act(async () => {
      fireEvent.click(screen.getByText('eleve2'));
    });

    await waitFor(() => {
      expect(screen.getByText(/Aucun résultat enregistré pour le moment/i)).toBeInTheDocument();
    });
  });
});
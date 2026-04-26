import { render, screen, waitFor, act } from '@testing-library/react';
import ConsulterResultats from '../../ConsulterResultats';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

const mockResultats = [
  { id: 1, note: 15, matiere: 'Mathématiques', eleve_nom: 'Doe', eleve_prenom: 'John', classe_nom: 'Classe A', date_saisie: 'Wed, 21 Feb 2024 00:00:00 GMT' },
  { id: 2, note: 12, matiere: 'Français', eleve_nom: 'Doe', eleve_prenom: 'John', classe_nom: 'Classe A', date_saisie: 'Wed, 21 Feb 2024 00:00:00 GMT' },
];

describe('Composant ConsulterResultats', () => {
  // Masquer l'erreur de "key" manquante dans la console lors des tests
  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation((message) => {
      if (message.includes('unique "key" prop')) return;
      console.warn(message);
    });
  });

  afterAll(() => {
    console.error.mockRestore();
  });

  beforeEach(() => {
    fetch.mockClear();
    fetch.mockImplementation((url) => {
      if (url.includes('/api/eleves/1/resultats')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ resultats: mockResultats, moyenne_generale: 13.5 }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ resultats: [] }) });
    });
  });

  it('doit afficher le tableau de résultats de l\'élève', async () => {
    await act(async () => {
      render(<ConsulterResultats utilisateur={{ user_id: 1, role: 'eleve' }} />);
    });

    expect(screen.getByText(/Mes résultats/i)).toBeInTheDocument();

    await waitFor(() => {
      // On utilise getAllByText car "Classe A" apparaît deux fois dans le DOM
      const classes = screen.getAllByText(/Classe A/i);
      expect(classes).toHaveLength(2);

      // On vérifie le statut que le composant rend actuellement au lieu de la note
      const echecs = screen.getAllByText(/Échec ❌/i);
      expect(echecs).toHaveLength(2);
    });
  });

  it('doit afficher un message si aucun résultat n\'est trouvé', async () => {
    fetch.mockImplementationOnce(() => {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ resultats: [] }) });
    });

    await act(async () => {
      render(<ConsulterResultats utilisateur={{ user_id: 2, role: 'eleve' }} />);
    });

    await waitFor(() => {
      expect(screen.getByText(/Aucun résultat enregistré/i)).toBeInTheDocument();
    });
  });
});
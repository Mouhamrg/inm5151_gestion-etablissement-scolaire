import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import LierParentEleve from '../../LierParentEleve';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

const mockParents = [
  { id: 1, identifiant: 'parent@test.com', nom: 'Doe', prenom: 'John' },
];
const mockEleves = [
  { id: 2, identifiant: 'eleve1', nom: 'Doe', prenom: 'Kid' },
];

describe('Composant LierParentEleve', () => {
  beforeEach(() => {
    fetch.mockClear();
    // Utilisation d'un mock robuste qui prend en charge les appels GET (listes) et POST (création)
    fetch.mockImplementation(async (url, options) => {
      if (url.includes('/api/users')) {
        return {
          ok: true,
          json: async () => [
            { ...mockParents[0], role: 'parent' },
            { ...mockEleves[0], role: 'eleve' }
          ],
        };
      }

      if (url.includes('/api/parents/1/eleves')) {
        // Interception de l'enregistrement du lien
        if (options && options.method === 'POST') {
          return { ok: true, json: async () => ({ message: 'Lien créé avec succès' }) };
        }
        // Interception du chargement des élèves déjà liés
        return { ok: true, json: async () => [] };
      }

      return { ok: true, json: async () => ({}) };
    });
  });

  it('doit afficher les listes déroulantes de parents et élèves', async () => {
    await act(async () => {
      render(<LierParentEleve rafraichir={0} />);
    });

    expect(screen.getByText('Lier un parent à un élève')).toBeInTheDocument();

    await waitFor(() => {
      // Le composant affiche uniquement l'identifiant
      expect(screen.getByText('parent@test.com')).toBeInTheDocument();
      expect(screen.getByText('eleve1')).toBeInTheDocument();
    });
  });

  it('doit désactiver le bouton de soumission si les champs sont vides', async () => {
    await act(async () => {
      render(<LierParentEleve rafraichir={0} />);
    });

    await waitFor(() => expect(screen.getByText('parent@test.com')).toBeInTheDocument());

    const btnLier = screen.getByText(/Lier le parent à l'élève/i);

    // Au lieu de chercher une erreur suite à un clic impossible, on vérifie que le bouton est désactivé
    expect(btnLier).toBeDisabled();
  });

  it('doit appeler l\'API et afficher un succès lors d\'une liaison réussie', async () => {
    await act(async () => {
      render(<LierParentEleve rafraichir={0} />);
    });

    await waitFor(() => expect(screen.getByText('parent@test.com')).toBeInTheDocument());

    const selectParent = screen.getByLabelText(/Parent/i);
    const selectEleve = screen.getByLabelText(/Élève à lier/i);

    await act(async () => {
      fireEvent.change(selectParent, { target: { value: '1' } });
      fireEvent.change(selectEleve, { target: { value: '2' } });
    });

    const btnLier = screen.getByText(/Lier le parent à l'élève/i);

    // Le bouton doit maintenant être actif
    expect(btnLier).not.toBeDisabled();

    await act(async () => {
      fireEvent.click(btnLier);
    });

    await waitFor(() => {
      // On vérifie l'URL exacte appelée par le composant (sans le /2 à la fin)
      expect(fetch).toHaveBeenCalledWith(
          'http://127.0.0.1:5000/api/parents/1/eleves',
          expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({ eleve_id: 2 })
          })
      );
      // On vérifie le message de succès affiché dans le DOM local
      expect(screen.getByText(/a été lié au parent/i)).toBeInTheDocument();
    });
  });

  it('doit afficher une erreur si l\'API renvoie une erreur', async () => {
    // On force un échec pour le POST dans ce test spécifique
    fetch.mockImplementation(async (url, options) => {
      if (url.includes('/api/users')) return { ok: true, json: async () => [{ ...mockParents[0], role: 'parent' }, { ...mockEleves[0], role: 'eleve' }] };
      if (url.includes('/api/parents/1/eleves')) {
        if (options && options.method === 'POST') {
          return { ok: false, json: async () => ({ erreur: 'Lien déjà existant' }) };
        }
        return { ok: true, json: async () => [] };
      }
      return { ok: true, json: async () => ({}) };
    });

    await act(async () => {
      render(<LierParentEleve rafraichir={0} />);
    });

    await waitFor(() => expect(screen.getByText('parent@test.com')).toBeInTheDocument());

    const selectParent = screen.getByLabelText(/Parent/i);
    const selectEleve = screen.getByLabelText(/Élève à lier/i);

    await act(async () => {
      fireEvent.change(selectParent, { target: { value: '1' } });
      fireEvent.change(selectEleve, { target: { value: '2' } });
    });

    const btnLier = screen.getByText(/Lier le parent à l'élève/i);
    await act(async () => {
      fireEvent.click(btnLier);
    });

    await waitFor(() => {
      expect(screen.getByText('Lien déjà existant')).toBeInTheDocument();
    });
  });
});
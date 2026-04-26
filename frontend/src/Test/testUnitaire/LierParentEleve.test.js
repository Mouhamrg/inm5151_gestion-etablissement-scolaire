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
        if (options && options.method === 'POST') {
          return { ok: true, json: async () => ({ message: 'Lien créé avec succès' }) };
        }
        return { ok: true, json: async () => [] };
      }

      return { ok: true, json: async () => ({}) };
    });
  });

  it('doit afficher les listes déroulantes de parents et élèves', async () => {
    await act(async () => {
      render(<LierParentEleve rafraichir={0} onToast={jest.fn()} />);
    });

    expect(screen.getByText('Lier un parent à un élève')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('parent@test.com')).toBeInTheDocument();
      expect(screen.getByText('eleve1')).toBeInTheDocument();
    });
  });

  it('doit désactiver le bouton de soumission si les champs sont vides', async () => {
    await act(async () => {
      render(<LierParentEleve rafraichir={0} onToast={jest.fn()} />);
    });

    await waitFor(() => expect(screen.getByText('parent@test.com')).toBeInTheDocument());
    const btnLier = screen.getByText(/Lier le parent à l'élève/i);
    expect(btnLier).toBeDisabled();
  });

  it('doit appeler l\'API et appeler onToast lors d\'une liaison réussie', async () => {
    const mockOnToast = jest.fn(); // On crée un mock pour onToast
    await act(async () => {
      render(<LierParentEleve rafraichir={0} onToast={mockOnToast} />);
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
      expect(fetch).toHaveBeenCalledWith(
          'http://127.0.0.1:5000/api/parents/1/eleves',
          expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({ eleve_id: 2 })
          })
      );
      // On vérifie que onToast a été appelé avec le bon message au lieu de chercher dans le DOM
      expect(mockOnToast).toHaveBeenCalledWith(expect.stringMatching(/a été lié au parent/i));
    });
  });

  it('doit afficher une erreur si l\'API renvoie une erreur', async () => {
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
      render(<LierParentEleve rafraichir={0} onToast={jest.fn()} />);
    });

    await waitFor(() => expect(screen.getByText('parent@test.com')).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText(/Parent/i), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText(/Élève à lier/i), { target: { value: '2' } });

    await act(async () => {
      fireEvent.click(screen.getByText(/Lier le parent à l'élève/i));
    });

    await waitFor(() => {
      expect(screen.getByText('Lien déjà existant')).toBeInTheDocument();
    });
  });
});
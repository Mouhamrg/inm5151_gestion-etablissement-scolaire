import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import RetirerAffectation from '../../RetirerAffectation';
import '@testing-library/jest-dom';

global.fetch = jest.fn();
global.alert = jest.fn();
global.confirm = jest.fn();

const mockAffectationsEleves = [
  { id: 1, eleve_nom: 'Doe John', classe_nom: 'Classe A' },
];

const mockAffectationsEnseignants = [
  { id: 2, enseignant_nom: 'Smith Jane', classe_nom: 'Classe B', matiere: 'Maths' },
];

describe('Composant RetirerAffectation', () => {
  beforeEach(() => {
    fetch.mockClear();
    global.alert.mockClear();
    global.confirm.mockClear();
    fetch.mockImplementation((url) => {
      if (url.includes('/api/affectations/eleve')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockAffectationsEleves) });
      }
      if (url.includes('/api/affectations/enseignant')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockAffectationsEnseignants) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
  });

  it('doit afficher les onglets et la liste des affectations d\'élèves par défaut', async () => {
    await act(async () => {
      render(<RetirerAffectation />);
    });

    expect(screen.getByText('Retirer une affectation')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Doe John', { exact: false })).toBeInTheDocument();
      expect(screen.getByText(/Classe A/i, { exact: false })).toBeInTheDocument();
    });
  });

  it('doit permettre de basculer sur l\'onglet Enseignants', async () => {
    await act(async () => {
      render(<RetirerAffectation />);
    });

    const ongletEnseignants = screen.getByRole('button', { name: 'Enseignants' });
    await act(async () => {
      fireEvent.click(ongletEnseignants);
    });

    await waitFor(() => {
      expect(screen.getByText('Smith Jane', { exact: false })).toBeInTheDocument();
      expect(screen.getByText(/Classe B/i, { exact: false })).toBeInTheDocument();
    });
  });

  it('doit permettre de retirer un élève après confirmation', async () => {
    await act(async () => {
      render(<RetirerAffectation />);
    });

    await waitFor(() => expect(screen.getByText('Doe John', { exact: false })).toBeInTheDocument());

    global.confirm.mockReturnValueOnce(true);

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Succès' }),
    });

    const btnRetirer = screen.getByRole('button', { name: 'Retirer' });
    await act(async () => {
      fireEvent.click(btnRetirer);
    });

    await waitFor(() => {
      expect(global.confirm).toHaveBeenCalledWith('Retirer cet élève de la classe ?');
      expect(fetch).toHaveBeenCalledWith(
        'http://127.0.0.1:5000/api/affectations/eleve/1',
        expect.objectContaining({ method: 'DELETE' })
      );
      // L'élément devrait disparaître de la liste (optimiste ou après refetch)
      expect(screen.queryByText('Doe John', { exact: false })).not.toBeInTheDocument();
    });
  });

  it('ne doit pas retirer si on annule la confirmation', async () => {
    await act(async () => {
      render(<RetirerAffectation />);
    });

    await waitFor(() => expect(screen.getByText('Doe John', { exact: false })).toBeInTheDocument());

    global.confirm.mockReturnValueOnce(false);

    const btnRetirer = screen.getByRole('button', { name: 'Retirer' });
    await act(async () => {
      fireEvent.click(btnRetirer);
    });

    expect(global.confirm).toHaveBeenCalledWith('Retirer cet élève de la classe ?');
    expect(fetch).not.toHaveBeenCalledWith(expect.stringContaining('/api/affectations/eleve/1'), expect.anything());
  });

  it('doit afficher un message si aucune affectation n\'est trouvée', async () => {
    fetch.mockImplementation((url) => {
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });

    await act(async () => {
      render(<RetirerAffectation />);
    });

    await waitFor(() => {
      expect(screen.getByText("Aucune affectation d'élève.")).toBeInTheDocument();
    });
  });
});
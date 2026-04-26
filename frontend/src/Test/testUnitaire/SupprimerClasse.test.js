import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import SupprimerClasse from '../../SupprimerClasse';
import '@testing-library/jest-dom';

global.fetch = jest.fn();
global.alert = jest.fn();
global.confirm = jest.fn();

const mockClasses = [
  { id: 1, nom: 'Classe A', niveau: '6e', annee_scolaire: '2023-2024' },
];

describe('Composant SupprimerClasse', () => {
  beforeEach(() => {
    fetch.mockClear();
    global.alert.mockClear();
    global.confirm.mockClear();
    fetch.mockImplementation((url) => {
      if (url.includes('/api/classes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockClasses) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
  });

  it('doit afficher la liste des classes', async () => {
    await act(async () => {
      render(<SupprimerClasse />);
    });

    expect(screen.getByText('Supprimer une classe')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Classe A')).toBeInTheDocument();
      expect(screen.getByText('6e')).toBeInTheDocument();
      expect(screen.getByText('2023-2024')).toBeInTheDocument();
    });
  });

  it('doit permettre de supprimer une classe après confirmation', async () => {
    await act(async () => {
      render(<SupprimerClasse />);
    });

    await waitFor(() => expect(screen.getByText('Classe A')).toBeInTheDocument());

    global.confirm.mockReturnValueOnce(true);

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Succès' }),
    });

    const btnSupprimer = screen.getAllByText('Supprimer')[0];
    await act(async () => {
      fireEvent.click(btnSupprimer);
    });

    await waitFor(() => {
      expect(global.confirm).toHaveBeenCalledWith('Êtes-vous sûr de vouloir supprimer cette classe ?');
      expect(fetch).toHaveBeenCalledWith(
        'http://127.0.0.1:5000/api/classes/1',
        expect.objectContaining({ method: 'DELETE' })
      );
      expect(global.alert).toHaveBeenCalledWith('Classe supprimée avec succès !');
    });
  });

  it('ne doit pas supprimer si on annule la confirmation', async () => {
    await act(async () => {
      render(<SupprimerClasse />);
    });

    await waitFor(() => expect(screen.getByText('Classe A')).toBeInTheDocument());

    global.confirm.mockReturnValueOnce(false);

    const btnSupprimer = screen.getAllByText('Supprimer')[0];
    await act(async () => {
      fireEvent.click(btnSupprimer);
    });

    expect(global.confirm).toHaveBeenCalledWith('Êtes-vous sûr de vouloir supprimer cette classe ?');
    expect(fetch).not.toHaveBeenCalledWith(expect.stringContaining('/api/classes/1'), expect.anything());
  });
});
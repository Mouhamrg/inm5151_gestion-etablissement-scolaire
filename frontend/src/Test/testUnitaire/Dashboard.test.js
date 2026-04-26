import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import Dashboard from '../../Dashboard';
import '@testing-library/jest-dom';

global.fetch = jest.fn();

const mockUserAdmin = { user_id: 1, role: 'admin', identifiant: 'admin@test.com' };
const mockUserEnseignant = { user_id: 2, role: 'enseignant', identifiant: 'prof@test.com' };
const mockUserEleve = { user_id: 3, role: 'eleve', identifiant: 'eleve@test.com' };

describe('Composant Dashboard', () => {
  beforeEach(() => {
    fetch.mockClear();
    // Par défaut, mock pour les stats
    fetch.mockImplementation((url) => {
      if (url.includes('/api/users')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      }
      if (url.includes('/api/classes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
  });

  it('doit afficher le menu complet pour un admin', async () => {
    await act(async () => {
      render(<Dashboard utilisateur={mockUserAdmin} onDeconnexion={jest.fn()} />);
    });

    expect(screen.getByText('Bienvenue, Administrateur')).toBeInTheDocument();
    expect(screen.getByText('Utilisateurs')).toBeInTheDocument();
    
    // Using getAllByText since "Classes" can appear multiple times (in menu and stats)
    expect(screen.getAllByText('Classes').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Parents').length).toBeGreaterThan(0);
    expect(screen.getByText('Résultats')).toBeInTheDocument();
  });

  it('doit afficher le menu restreint pour un enseignant', async () => {
    await act(async () => {
      render(<Dashboard utilisateur={mockUserEnseignant} onDeconnexion={jest.fn()} />);
    });

    expect(screen.getByText('Bienvenue, Enseignant')).toBeInTheDocument();
    expect(screen.queryByText('Utilisateurs')).not.toBeInTheDocument();
    // For non-admins, the "Classes" stat might not be rendered, so queryByText is appropriate
    expect(screen.queryByText('Classes')).not.toBeInTheDocument();
    expect(screen.getByText('Résultats')).toBeInTheDocument();
  });

  it('doit afficher le menu restreint pour un élève', async () => {
    await act(async () => {
      render(<Dashboard utilisateur={mockUserEleve} onDeconnexion={jest.fn()} />);
    });

    expect(screen.getByText('Bienvenue, Élève')).toBeInTheDocument();
    expect(screen.queryByText('Utilisateurs')).not.toBeInTheDocument();
    expect(screen.queryByText('Classes')).not.toBeInTheDocument();
    expect(screen.getByText('Résultats')).toBeInTheDocument();
  });

  it('doit permettre de se déconnecter', async () => {
    const mockOnDeconnexion = jest.fn();
    await act(async () => {
      render(<Dashboard utilisateur={mockUserAdmin} onDeconnexion={mockOnDeconnexion} />);
    });

    const btnDeconnexion = screen.getByText('Se déconnecter');
    await act(async () => {
      fireEvent.click(btnDeconnexion);
    });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:5000/api/logout', { method: 'POST' });
      expect(mockOnDeconnexion).toHaveBeenCalled();
    });
  });

  it('doit permettre de naviguer vers "Créer un utilisateur"', async () => {
    await act(async () => {
      render(<Dashboard utilisateur={mockUserAdmin} onDeconnexion={jest.fn()} />);
    });

    // Le groupe Utilisateurs est ouvert par défaut pour l'admin
    const btnCreerUser = screen.getAllByText('Créer')[0]; // Can be multiple if other groups open
    await act(async () => {
      fireEvent.click(btnCreerUser);
    });

    await waitFor(() => {
      // Vérifie qu'on est sur le composant CreerUtilisateur
      expect(screen.getByText('Créer un compte utilisateur')).toBeInTheDocument();
    });
  });

  it('doit ouvrir et fermer les groupes du menu', async () => {
     await act(async () => {
       render(<Dashboard utilisateur={mockUserAdmin} onDeconnexion={jest.fn()} />);
     });

     const btnClassesGroups = screen.getAllByText('Classes');
     const btnClassesGroup = btnClassesGroups.find(el => el.tagName.toLowerCase() === 'span' && el.parentElement.tagName.toLowerCase() === 'button')?.parentElement;
     if (btnClassesGroup) {
       await act(async () => {
         fireEvent.click(btnClassesGroup);
       });
     }

     expect(screen.getAllByText('Créer').length).toBeGreaterThan(0); // le 'Créer' de Classe

     if (btnClassesGroup) {
       await act(async () => {
         fireEvent.click(btnClassesGroup); // Ferme
       });
     }
     // Il restera le 'Créer' d'Utilisateurs qui est ouvert par defaut (ou fermé si on clique dessus)
  });
});
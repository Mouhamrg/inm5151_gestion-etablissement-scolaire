import '@testing-library/jest-dom';
import { render, screen, fireEvent} from '@testing-library/react';
import LoginPage from '../../LoginPage';

// On isole complètement le composant de l'extérieur (Test Unitaire).
global.fetch = jest.fn();

describe('Tests Unitaires du composant LoginPage', () => {
  let mockOnLoginSuccess;

  beforeEach(() => {
    mockOnLoginSuccess = jest.fn();
    fetch.mockClear();
  });

  // TEST UNITAIRE 1 : Vérifier le rendu initial (l'unité s'affiche-t-elle ?)
  it('doit initialiser le composant avec des champs vides', () => {
    render(<LoginPage onLoginSuccess={mockOnLoginSuccess} />);

    const inputIdentifiant = screen.getByLabelText(/Adresse courriel/i);
    const inputMotDePasse = screen.getByLabelText(/Mot de passe/i);

    expect(inputIdentifiant.value).toBe('');
    expect(inputMotDePasse.value).toBe('');
  });

  // TEST UNITAIRE 2 : Vérifier la mise à jour de l'état local (Typing)
  it('doit mettre à jour la valeur des champs quand on tape dedans', () => {
    render(<LoginPage onLoginSuccess={mockOnLoginSuccess} />);

    const inputIdentifiant = screen.getByLabelText(/Adresse courriel/i);
    fireEvent.change(inputIdentifiant, { target: { value: 'monemail@test.com' } });

    // On vérifie que le "useState" interne a bien fonctionné
    expect(inputIdentifiant.value).toBe('monemail@test.com');
  });

  // TEST UNITAIRE 3 : Vérifier la logique conditionnelle de rendu (Erreurs locales)
  it('doit empêcher la soumission et afficher une erreur si les champs sont vides', () => {
    render(<LoginPage onLoginSuccess={mockOnLoginSuccess} />);

    const bouton = screen.getByRole('button', { name: /Se connecter/i });
    fireEvent.click(bouton); // On simule le clic sans rien remplir

    // On vérifie que l'erreur s'affiche dans le DOM du composant
    expect(screen.getByText('Veuillez renseigner ce champ.')).toBeInTheDocument();

    // On vérifie que le composant n'a pas tenté d'appeler l'extérieur (fetch)
    expect(fetch).not.toHaveBeenCalled();
  });
});
import { render, screen, act } from '@testing-library/react';
import App from '../../App';
import '@testing-library/jest-dom';

describe('Composant App', () => {
  it('doit afficher la page de connexion par défaut', async () => {
    await act(async () => {
      render(<App />);
    });
    // Let's use a query that's less prone to matching multiple times or not finding the text.
    // Based on LoginPage structure, we have "AGES" or "Se connecter"
    expect(screen.getByRole('button', { name: /Se connecter/i })).toBeInTheDocument();
  });
});
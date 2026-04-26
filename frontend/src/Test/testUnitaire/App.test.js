import { render, screen, act } from '@testing-library/react';
import App from '../../App';
import '@testing-library/jest-dom';

describe('Composant App', () => {
  it('doit afficher la page de connexion par défaut', async () => {
    await act(async () => {
      render(<App />);
    });

    expect(screen.getByRole('button', { name: /Se connecter/i })).toBeInTheDocument();
  });
});
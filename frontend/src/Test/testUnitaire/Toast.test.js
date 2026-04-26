import { render, screen, act } from '@testing-library/react';
import Toast from '../../Toast';
import '@testing-library/jest-dom';

describe('Composant Toast', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('ne doit rien afficher si le message est vide', async () => {
    const { container } = await act(async () => render(<Toast message="" type="succes" onClose={jest.fn()} />));
    expect(container.firstChild).toBeNull();
  });

  it('doit afficher le message si fourni', async () => {
    await act(async () => {
      render(<Toast message="Test message" type="succes" onClose={jest.fn()} />);
    });
    expect(screen.getByText('Test message')).toBeInTheDocument();
  });

  it('doit appeler onClose après le délai', async () => {
    const mockOnClose = jest.fn();
    await act(async () => {
      render(<Toast message="Test message" type="succes" onClose={mockOnClose} />);
    });

    act(() => {
      jest.advanceTimersByTime(3000); // 3000ms
    });

    expect(mockOnClose).toHaveBeenCalled();
  });
});
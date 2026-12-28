import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { handleCardGridKeys, keepOneTabStop } from '../gridKeys';

const onAdd = vi.fn();
const onRemove = vi.fn();

function Grid() {
  return (
    <div role="grid" tabIndex={-1} onKeyDown={handleCardGridKeys} data-testid="grid">
      {['a', 'b', 'c'].map((name) => (
        <div key={name}>
          <button type="button" className="card-image-button">
            {name}
          </button>
          <button type="button" data-remove onClick={() => onRemove(name)}>
            less {name}
          </button>
          <button type="button" data-add onClick={() => onAdd(name)}>
            more {name}
          </button>
          <input aria-label={`note ${name}`} />
        </div>
      ))}
    </div>
  );
}

// jsdom has no layout: every cell sits at the same offsetTop, so this is one row of three.
describe('handleCardGridKeys', () => {
  it('walks the cards with the arrows and stops at the ends', async () => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
    const user = userEvent.setup();
    render(<Grid />);
    screen.getByRole('button', { name: 'a' }).focus();

    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(screen.getByRole('button', { name: 'c' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('button', { name: 'b' })).toHaveFocus();
  });

  it('changes the copies of the card in focus, and not while zooming or typing', async () => {
    onAdd.mockClear();
    onRemove.mockClear();
    const user = userEvent.setup();
    render(<Grid />);
    screen.getByRole('button', { name: 'b' }).focus();

    await user.keyboard('+=-');
    expect(onAdd.mock.calls).toEqual([['b'], ['b']]);
    expect(onRemove.mock.calls).toEqual([['b']]);

    await user.keyboard('{Control>}+-{/Control}');
    screen.getByRole('textbox', { name: 'note b' }).focus();
    await user.keyboard('+-');
    expect(onAdd).toHaveBeenCalledTimes(2);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});

describe('keepOneTabStop', () => {
  it('leaves only the buttons of the card in focus in the Tab order', () => {
    render(<Grid />);
    const grid = screen.getByTestId('grid');
    const reachable = () =>
      screen
        .getAllByRole('button')
        .filter((button) => button.tabIndex === 0)
        .map((button) => button.textContent);

    keepOneTabStop(grid, null);
    expect(reachable()).toEqual(['a', 'less a', 'more a']);
    keepOneTabStop(grid, screen.getByRole('button', { name: 'less c' }));
    expect(reachable()).toEqual(['c', 'less c', 'more c']);
  });
});

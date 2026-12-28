import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import i18n from '../../../plugins/i18n';
import { makeCard } from '../../../test/factories';
import { CardDetailSteps } from '../CardDetailSteps';

const cards = ['a', 'b', 'c'].map((id) => makeCard({ id, name: id }));

describe('CardDetailSteps', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('walks the list with its buttons and the arrow keys', () => {
    const onStep = vi.fn();
    render(<CardDetailSteps cardId="b" siblings={cards} onStep={onStep} hasKeys />);
    expect(screen.getByText('2 of 3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next card' }));
    fireEvent.click(screen.getByRole('button', { name: 'Previous card' }));
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' });

    expect(onStep.mock.calls.map(([card]) => card.id)).toEqual(['c', 'a', 'c', 'a']);
  });

  it('stops at the ends', () => {
    const onStep = vi.fn();
    render(<CardDetailSteps cardId="c" siblings={cards} onStep={onStep} hasKeys />);
    expect(screen.getByRole('button', { name: 'Next card' })).toBeDisabled();
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(onStep).not.toHaveBeenCalled();
  });

  it('leaves the arrows to a field being typed in', () => {
    const onStep = vi.fn();
    render(
      <>
        <input aria-label="notes" />
        <CardDetailSteps cardId="b" siblings={cards} onStep={onStep} hasKeys />
      </>
    );
    fireEvent.keyDown(screen.getByLabelText('notes'), { key: 'ArrowRight' });
    expect(onStep).not.toHaveBeenCalled();
  });

  it('draws nothing for a card opened on its own', () => {
    const { container } = render(<CardDetailSteps cardId="a" siblings={[cards[0]]} onStep={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});

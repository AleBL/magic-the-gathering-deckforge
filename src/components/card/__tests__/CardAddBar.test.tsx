import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import { CardAddBar } from '../CardAddBar';
import { useDeckStore } from '../../../store/useDeckStore';
import { makeCard } from '../../../test/factories';

describe('CardAddBar', () => {
  // The name says where the card goes: every result has an "Add", so the label alone would not.
  it('names the card and the deck it adds to', () => {
    const card = makeCard({ name: 'Lightning Bolt' });
    render(<CardAddBar card={card} onAdd={vi.fn()} inDeckCount={0} targetName="Burn" />);

    expect(
      screen.getByRole('button', {
        name: i18n.t('cardDetails.addToNamedDeck', { card: 'Lightning Bolt', deck: 'Burn' })
      })
    ).toBeInTheDocument();
  });

  it('says a new deck starts when none is open', () => {
    const card = makeCard({ name: 'Lightning Bolt' });
    render(<CardAddBar card={card} onAdd={vi.fn()} inDeckCount={0} targetName={null} />);

    expect(
      screen.getByRole('button', { name: i18n.t('cardDetails.addToNewDeck', { card: 'Lightning Bolt' }) })
    ).toBeInTheDocument();
  });

  it('adds one copy per click and a playset with Shift', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    const card = makeCard({ name: 'Lightning Bolt' });
    render(<CardAddBar card={card} onAdd={onAdd} inDeckCount={0} targetName="Burn" />);
    const button = screen.getByRole('button');

    await user.click(button);
    expect(onAdd).toHaveBeenCalledTimes(1);

    await user.keyboard('{Shift>}');
    await user.click(button);
    await user.keyboard('{/Shift}');
    expect(onAdd).toHaveBeenCalledTimes(5);
    expect(onAdd).toHaveBeenLastCalledWith(card);
  });

  // Touch has no Shift: holding the button adds the playset, and the click that ends the press
  // adds nothing more.
  it('adds a playset on a long touch press and nothing on its release', () => {
    vi.useFakeTimers();
    try {
      const onAdd = vi.fn();
      const card = makeCard({ name: 'Lightning Bolt' });
      render(<CardAddBar card={card} onAdd={onAdd} inDeckCount={0} targetName="Burn" />);
      const button = screen.getByRole('button');

      fireEvent.pointerDown(button, { pointerType: 'touch' });
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(onAdd).toHaveBeenCalledTimes(4);

      fireEvent.pointerUp(button, { pointerType: 'touch' });
      fireEvent.click(button);
      expect(onAdd).toHaveBeenCalledTimes(4);

      // A short tap is still one copy.
      fireEvent.pointerDown(button, { pointerType: 'touch' });
      fireEvent.pointerUp(button, { pointerType: 'touch' });
      fireEvent.click(button);
      expect(onAdd).toHaveBeenCalledTimes(5);
    } finally {
      vi.useRealTimers();
    }
  });

  // The deck's copies change here; a card in the deck under another printing counts too.
  it('turns into the copies in the deck, and a minus takes out one of that name', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    const card = makeCard({ id: 'bolt-new', name: 'Lightning Bolt', printed_name: undefined });
    useDeckStore.setState({
      currentDeck: [
        makeCard({ id: 'bolt-old', name: 'Lightning Bolt' }),
        makeCard({ id: 'bolt-old', name: 'Lightning Bolt' }),
        makeCard({ id: 'mountain', name: 'Mountain' })
      ]
    });
    render(<CardAddBar card={card} onAdd={onAdd} inDeckCount={2} targetName="Burn" />);
    expect(screen.getByText('2').parentElement).toHaveTextContent(`2 ${i18n.t('cardDetails.inDeckShort')}`);

    await user.click(screen.getByRole('button', { name: i18n.t('cardDetails.addCopyOf', { name: 'Lightning Bolt' }) }));
    expect(onAdd).toHaveBeenCalledWith(card);

    await user.click(
      screen.getByRole('button', { name: i18n.t('cardDetails.removeCopyOf', { name: 'Lightning Bolt' }) })
    );
    expect(useDeckStore.getState().currentDeck.map((entry) => entry.id)).toEqual(['bolt-old', 'mountain']);
  });

  it('keeps the focus on the card when the first copy swaps Add for the stepper', async () => {
    const user = userEvent.setup();
    const card = makeCard({ name: 'Lightning Bolt', printed_name: undefined });
    const { rerender } = render(<CardAddBar card={card} onAdd={vi.fn()} inDeckCount={0} targetName="Burn" />);

    await user.click(screen.getByRole('button'));
    rerender(<CardAddBar card={card} onAdd={vi.fn()} inDeckCount={1} targetName="Burn" />);

    expect(
      screen.getByRole('button', { name: i18n.t('cardDetails.addCopyOf', { name: 'Lightning Bolt' }) })
    ).toHaveFocus();
  });
});

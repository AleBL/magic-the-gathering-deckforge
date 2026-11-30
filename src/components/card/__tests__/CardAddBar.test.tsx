import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import { CardAddBar } from '../CardAddBar';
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

  it('shows how many copies the open deck already holds', () => {
    const card = makeCard({ name: 'Lightning Bolt' });
    const { rerender } = render(<CardAddBar card={card} onAdd={vi.fn()} inDeckCount={0} targetName="Burn" />);
    expect(screen.queryByText(i18n.t('cardDetails.inDeckCount', { count: 0 }))).toBeNull();

    rerender(<CardAddBar card={card} onAdd={vi.fn()} inDeckCount={3} targetName="Burn" />);
    expect(screen.getByText(i18n.t('cardDetails.inDeckCount', { count: 3 }))).toBeInTheDocument();
  });
});

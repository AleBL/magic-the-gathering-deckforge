import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import { DeckCardListItem } from '../DeckCardListItem';
import { makeCard } from '../../../test/factories';

const renderRow = (overrides: Partial<Parameters<typeof DeckCardListItem>[0]> = {}) => {
  const props = {
    card: makeCard({ name: 'Lightning Bolt', printed_name: 'Lightning Bolt' }),
    count: 4,
    isRemovable: true,
    isTokenZone: false,
    onToggleCommander: vi.fn(),
    onAddToDeck: vi.fn(),
    onRemoveFromDeck: vi.fn(),
    onSelectCard: vi.fn(),
    onHoverEnter: vi.fn(),
    onHoverMove: vi.fn(),
    onHoverLeave: vi.fn(),
    ...overrides
  };
  render(<DeckCardListItem {...props} />);
  return props;
};

describe('DeckCardListItem', () => {
  // A row that is itself a button swallowed its quick actions for a screen reader.
  it('keeps the quick actions out of the button that opens the card', () => {
    renderRow();

    const open = screen.getByRole('button', { name: 'Lightning Bolt' });
    expect(within(open).queryAllByRole('button')).toHaveLength(0);
    expect(open).toHaveAccessibleDescription(i18n.t('cardDetails.copiesInDeck', { count: 4 }));
  });

  it('names each quick action after the card it acts on', async () => {
    const user = userEvent.setup();
    const props = renderRow();

    await user.click(screen.getByRole('button', { name: i18n.t('cardDetails.addCopyOf', { name: 'Lightning Bolt' }) }));
    await user.click(
      screen.getByRole('button', { name: i18n.t('cardDetails.removeCopyOf', { name: 'Lightning Bolt' }) })
    );

    expect(props.onAddToDeck).toHaveBeenCalledTimes(1);
    expect(props.onRemoveFromDeck).toHaveBeenCalledTimes(1);
    expect(props.onSelectCard).not.toHaveBeenCalled();
  });

  // The row stays a mouse target, without being a button around the others.
  it('opens the card from a click elsewhere on the row', async () => {
    const user = userEvent.setup();
    const props = renderRow({ isRemovable: false });

    await user.click(screen.getByText('4'));

    expect(props.onSelectCard).toHaveBeenCalledWith(props.card);
  });

  // The count sits between − and +: a tap that misses them is not a request to open the card.
  it('leaves the card closed when the count in the stepper is clicked', async () => {
    const user = userEvent.setup();
    const props = renderRow();

    await user.click(screen.getByText('4'));

    expect(props.onSelectCard).not.toHaveBeenCalled();
  });

  it.each([
    ['commander', true],
    ['brawl', true],
    ['legacy', false]
  ] as const)('offers a legendary card as the commander in %s: %s', async (activeFormat, offered) => {
    const card = makeCard({ name: 'Teferi', printed_name: 'Teferi', type_line: 'Legendary Planeswalker — Teferi' });
    renderRow({ card, activeFormat });

    await userEvent.click(
      screen.getByRole('button', { name: i18n.t('cardDetails.moreOptionsFor', { name: 'Teferi' }) })
    );
    expect(screen.queryAllByRole('menuitem', { name: i18n.t('cardDetails.setAsCommander') })).toHaveLength(
      offered ? 1 : 0
    );
  });

  it('removes every copy from the row menu', async () => {
    const user = userEvent.setup();
    const props = renderRow();

    await user.click(
      screen.getByRole('button', { name: i18n.t('cardDetails.moreOptionsFor', { name: 'Lightning Bolt' }) })
    );
    await user.click(screen.getByRole('menuitem', { name: i18n.t('cardDetails.deleteCard') }));

    expect(props.onRemoveFromDeck).toHaveBeenCalledTimes(4);
    expect(props.onSelectCard).not.toHaveBeenCalled();
  });

  it('opens the card from its name', async () => {
    const user = userEvent.setup();
    const props = renderRow();

    await user.click(screen.getByRole('button', { name: 'Lightning Bolt' }));

    expect(props.onSelectCard).toHaveBeenCalledWith(props.card);
  });
});

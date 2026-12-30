import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import DeckCommandersHeader from '../DeckCommandersHeader';
import { makeCard } from '../../../test/factories';
import { Card } from '../../../types/Card';

const atraxa = makeCard({
  id: 'atraxa',
  name: "Atraxa, Praetors' Voice",
  printed_name: undefined,
  type_line: 'Legendary Creature — Phyrexian Angel Horror',
  isCommander: true,
  legalities: { commander: 'banned' } as Card['legalities']
});

const setup = (isRemovable: boolean) => {
  const handlers = { onCardSelect: vi.fn(), onHoverEnter: vi.fn() };
  const view = render(
    <DeckCommandersHeader
      commanders={[atraxa]}
      cardSize="medium"
      viewMode="list"
      isRemovable={isRemovable}
      onHoverMove={vi.fn()}
      onHoverLeave={vi.fn()}
      onToggleCommander={vi.fn()}
      onAddToDeck={vi.fn()}
      onRemoveFromDeck={vi.fn()}
      onChangeArt={vi.fn()}
      activeFormat="commander"
      {...handlers}
    />
  );
  return { ...handlers, ...view };
};

describe('DeckCommandersHeader', () => {
  // The band took a row's place: it still opens the card, previews it and carries its verdict.
  it('opens, previews and judges the commander from its band', async () => {
    const user = userEvent.setup();
    const { container, onCardSelect, onHoverEnter } = setup(false);

    await user.click(screen.getByRole('button', { name: atraxa.name }));
    expect(onCardSelect).toHaveBeenCalledWith(atraxa);
    fireEvent.mouseEnter(container.querySelector('[data-deck-card-id="atraxa"]')!);
    expect(onHoverEnter.mock.calls.at(-1)?.[0]).toBe(atraxa);
    expect(screen.getByText(i18n.t('cardDetails.banned'))).toBeInTheDocument();
  });

  it('keeps the row with its buttons while the deck is edited', () => {
    const { container } = setup(true);
    expect(container.querySelector('.commander-band')).toBeNull();
    expect(
      screen.getByRole('button', { name: new RegExp(`^${i18n.t('cardDetails.addCopyOf', { name: '' })}`) })
    ).toBeInTheDocument();
  });
});

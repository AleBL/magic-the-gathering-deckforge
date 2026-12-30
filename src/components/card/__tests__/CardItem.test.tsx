import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CardItem from '../CardItem';
import i18n from '../../../plugins/i18n';
import { makeCard } from '../../../test/factories';
import { Card } from '../../../types/Card';

describe('CardItem', () => {
  it('renders the card art labelled with the name printed on it', () => {
    render(<CardItem card={makeCard({ name: 'Serra Angel', printed_name: 'Anjo de Serra' })} size="small" />);

    expect(screen.getByRole('img', { name: 'Anjo de Serra' })).toBeInTheDocument();
  });

  it('adds the card to the deck when the add button is clicked', async () => {
    const user = userEvent.setup();
    const onAddToDeck = vi.fn();
    const card = makeCard({ name: 'Llanowar Elves' });

    render(<CardItem card={card} size="small" onAddToDeck={onAddToDeck} />);

    // A search result names the deck: the collection stepper on the same tile owns the bare "+".
    await user.click(screen.getByRole('button', { name: i18n.t('cardDetails.addToDeck') }));

    expect(onAddToDeck).toHaveBeenCalledTimes(1);
    expect(onAddToDeck).toHaveBeenCalledWith(card);
  });

  it('calls the button on a deck card "add copy"', () => {
    const card = makeCard({ name: 'Llanowar Elves' });

    render(<CardItem card={card} size="small" onAddToDeck={vi.fn()} onRemoveFromDeck={vi.fn()} showRemoveButton />);

    expect(screen.getByRole('button', { name: i18n.t('cardDetails.addCopy') })).toBeInTheDocument();
  });

  it('shows a commander badge for a designated commander', () => {
    render(<CardItem card={makeCard({ name: 'Atraxa', isCommander: true })} size="small" />);

    expect(screen.getByText(i18n.t('cardDetails.commanderBadge'))).toBeInTheDocument();
  });

  // At size P the sheet was handed the grid's 146px scan and drew it at that size.
  it('opens the sheet with a readable image whatever the size in the grid', async () => {
    const user = userEvent.setup();
    const card = makeCard({
      name: 'Command Tower',
      printed_name: 'Command Tower',
      image_uris: {
        small: 'https://cards.scryfall.io/small/tower.jpg',
        normal: 'https://cards.scryfall.io/normal/tower.jpg'
      } as Card['image_uris']
    });
    render(<CardItem card={card} size="small" />);

    await user.click(screen.getByRole('img', { name: 'Command Tower' }));

    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByRole('img', { name: 'Command Tower' })).toHaveAttribute(
      'src',
      'https://cards.scryfall.io/normal/tower.jpg'
    );
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../plugins/i18n';
import { makeCard } from '../../../test/factories';
import { CollectionEntry } from '../../../types/Collection';
import { CollectionHighlights } from '../CollectionHighlights';

const entry = (name: string, usd: string | null, quantity: number, rarity = 'rare') =>
  ({
    id: name,
    quantity,
    card: makeCard({ id: name, name, printed_name: name, rarity, prices: { usd } as never })
  }) as unknown as CollectionEntry;

describe('CollectionHighlights', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('lists the six dearest owned cards, and splits the worth of every copy by rarity', () => {
    const onSelectCard = vi.fn();
    const entries = [
      ...[1, 2, 3, 4, 5].map((price) => entry(`Card ${price}`, `${price}`, 1)),
      entry('Playset', '10', 4, 'mythic'),
      entry('Eleventh', '0.5', 10, 'common'),
      entry('Wished', '99', 0, 'mythic'),
      entry('Unpriced', null, 2)
    ];
    render(<CollectionHighlights entries={entries} currency="usd" onSelectCard={onSelectCard} />);

    const jewels = screen.getAllByRole('button');
    expect(jewels.map((jewel) => jewel.querySelector('.collection-jewel-name')?.textContent)).toEqual([
      'Playset',
      'Card 5',
      'Card 4',
      'Card 3',
      'Card 2',
      'Card 1'
    ]);
    // 40 of 60, 15 of 60 and 5 of 60.
    expect(document.querySelector('.worth-key')).toHaveTextContent('Value:Mythic 67%Rare 25%Common 8%');

    fireEvent.click(jewels[0]);
    expect(onSelectCard).toHaveBeenCalledWith(entries[5].card);
  });

  it('is left out while nothing owned has a price', () => {
    const { container } = render(
      <CollectionHighlights entries={[entry('Unpriced', null, 2)]} currency="usd" onSelectCard={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import i18n from '../../../plugins/i18n';
import { makeCard } from '../../../test/factories';
import type { CollectionEntry } from '../../../types/Collection';
import { CollectionChecklistView } from '../CollectionChecklistView';

const ballista = makeCard({
  id: 'ballista',
  name: 'Walking Ballista',
  printed_name: undefined,
  set: '2xm',
  collector_number: '1'
});
const guide = makeCard({
  id: 'guide',
  name: 'Goblin Guide',
  printed_name: undefined,
  set: '2xm',
  collector_number: '2'
});

vi.mock('../../../services/setChecklist', () => ({ fetchSetCards: async () => [ballista, guide] }));
vi.mock('../../../services/collectionService', () => ({ incrementOwned: vi.fn(), toggleWishlist: vi.fn() }));

const owned: CollectionEntry = {
  id: ballista.id,
  oracleId: 'oracle-ballista',
  name: ballista.name,
  set: '2xm',
  rarity: 'rare',
  quantity: 3,
  wishlist: false,
  card: ballista,
  updatedAt: '2026-01-01T00:00:00.000Z'
};

describe('CollectionChecklistView', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  // A click on a card read as missing adds a copy, so a filter must never change what is owned.
  it('keeps an owned card owned when the filters hide it from the entries', async () => {
    render(
      <CollectionChecklistView
        entries={[]}
        allEntries={[owned]}
        matchesCard={() => true}
        setCode="2xm"
        onSelectCard={vi.fn()}
        scrollRef={{ current: null }}
      />
    );
    expect(await screen.findByRole('button', { name: /Walking Ballista/, pressed: true })).toBeInTheDocument();
  });

  it('lists only what the filters let through and still counts the whole set', async () => {
    render(
      <CollectionChecklistView
        entries={[]}
        allEntries={[owned]}
        matchesCard={(card) => card.name === 'Goblin Guide'}
        setCode="2xm"
        onSelectCard={vi.fn()}
        scrollRef={{ current: null }}
      />
    );
    expect(await screen.findByText('1 of 2 cards of the set')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.queryByText('Walking Ballista')).not.toBeInTheDocument();
  });
});

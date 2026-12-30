import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCard } from '../../test/factories';
import type { Card } from '../../types/Card';
import type { CollectionEntry } from '../../types/Collection';
import type { Deck } from '../../types/Deck';

// IndexedDB is not available under jsdom: two arrays, changed in place as Dexie's `modify` does.
const store = vi.hoisted(() => ({ decks: [] as unknown[], collection: [] as unknown[], written: 0 }));
vi.mock('../../db/database', () => {
  const table = (name: 'decks' | 'collection') => ({
    toArray: async () => structuredClone(store[name]),
    toCollection: () => ({
      modify: async (change: (row: unknown) => boolean) => {
        for (const row of store[name]) if (change(row) !== false) store.written += 1;
      }
    })
  });
  return {
    db: {
      decks: table('decks'),
      collection: table('collection'),
      transaction: async (_mode: string, _decks: unknown, _collection: unknown, scope: () => Promise<void>) => scope()
    }
  };
});

const { lastCardRefresh, refreshSavedCards } = await import('../savedCardRefresh');

const BOLT = '11111111-1111-4111-8111-111111111111';
const RING = '22222222-2222-4222-8222-222222222222';
const FAST = { requestGapMs: 0, retryDelayMs: 0 };
const saved = (id: string, overrides: Partial<Card> = {}) =>
  makeCard({
    id,
    name: 'Lightning Bolt',
    prices: { usd: '1.00', eur: '1.00' },
    legalities: { modern: 'legal' } as Card['legalities'],
    ...overrides
  });
const answer = (cards: Card[]) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ data: cards })));

describe('refreshSavedCards', () => {
  beforeEach(() => {
    window.localStorage.clear();
    store.written = 0;
    store.decks = [
      { id: 'changed', cards: [saved(BOLT)], revision: 'before' },
      { id: 'same', cards: [saved(RING)], revision: 'before' }
    ];
    store.collection = [{ id: BOLT, card: saved(BOLT), quantity: 3, updatedAt: '2026-01-01' }];
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('brings the price and the legality up to date, in the decks and in the collection', async () => {
    const banned = { prices: { usd: '9.00', eur: '8.00' }, legalities: { modern: 'banned' } as Card['legalities'] };
    vi.stubGlobal('fetch', answer([saved(BOLT, { ...banned, name: 'Renamed' }), saved(RING)]));

    await refreshSavedCards(FAST);

    const [changed, same] = store.decks as Deck[];
    expect(changed.cards[0]).toMatchObject({ ...banned, name: 'Lightning Bolt' });
    expect(changed.revision).not.toBe('before');
    expect(same.revision).toBe('before');
    // The date stays: it is what the backup reminder counts changes by.
    expect((store.collection as CollectionEntry[])[0]).toMatchObject({
      card: banned,
      quantity: 3,
      updatedAt: '2026-01-01'
    });
    expect(store.written).toBe(2);
    expect(lastCardRefresh()).not.toBeNull();
  });

  it('asks once a day, and never while offline', async () => {
    const scryfall = answer([saved(BOLT), saved(RING)]);
    vi.stubGlobal('fetch', scryfall);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValueOnce(false);
    await refreshSavedCards(FAST);
    expect(scryfall).not.toHaveBeenCalled();

    await refreshSavedCards(FAST);
    await refreshSavedCards(FAST);
    expect(scryfall).toHaveBeenCalledTimes(1);
  });

  it('writes nothing when Scryfall does not answer, and leaves ids it would refuse out', async () => {
    const scryfall = vi.fn<typeof fetch>(async () => new Response('', { status: 503 }));
    vi.stubGlobal('fetch', scryfall);
    (store.decks as Deck[])[1].cards.push(makeCard({ id: 'sample-card' }));

    await refreshSavedCards(FAST);

    expect(JSON.parse(String(scryfall.mock.calls[0][1]?.body)).identifiers).toEqual([{ id: BOLT }, { id: RING }]);
    expect(store.written).toBe(0);
    expect(lastCardRefresh()).toBeNull();
  });
});

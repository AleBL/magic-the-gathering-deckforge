import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CollectionEntry } from '../../types/Collection';
import { makeCard } from '../../test/factories';

/** What an import does to the copies already counted. Taps on the counters are covered in e2e/data-safety. */

const table = vi.hoisted(() => new Map<string, CollectionEntry>());
vi.mock('../../db/database', () => ({
  db: {
    collection: {
      get: async (id: string) => table.get(id),
      put: async (entry: CollectionEntry) => void table.set(entry.id, entry),
      delete: async (id: string) => void table.delete(id)
    },
    transaction: (_mode: string, _table: unknown, work: () => Promise<unknown>) => work()
  }
}));

const { mergeEntries } = await import('../collectionService');

const anEntry = (id: string, overrides: Partial<CollectionEntry> = {}): CollectionEntry => ({
  id,
  oracleId: `oracle-${id}`,
  name: `Card ${id}`,
  rarity: 'common',
  quantity: 1,
  wishlist: false,
  card: makeCard({ id, name: `Card ${id}` }),
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides
});

beforeEach(() => table.clear());

describe('mergeEntries', () => {
  it('adds the copies to the ones already owned and leaves the other cards alone', async () => {
    table.set('bolt', anEntry('bolt', { quantity: 2 }));
    table.set('opt', anEntry('opt', { quantity: 4 }));
    await mergeEntries([anEntry('bolt', { quantity: 3 }), anEntry('new', { quantity: 1 })]);
    expect([...table.values()].map(({ id, quantity }) => [id, quantity])).toEqual([
      ['bolt', 5],
      ['opt', 4],
      ['new', 1]
    ]);
  });

  it('counts a printing that the file lists twice', async () => {
    await mergeEntries([anEntry('bolt', { quantity: 2 }), anEntry('bolt', { quantity: 3 })]);
    expect(table.get('bolt')?.quantity).toBe(5);
  });

  it.each([
    [true, false],
    [false, true]
  ])('keeps a card wished on either side (%s, %s)', async (mine, theirs) => {
    table.set('bolt', anEntry('bolt', { wishlist: mine }));
    await mergeEntries([anEntry('bolt', { wishlist: theirs })]);
    expect(table.get('bolt')?.wishlist).toBe(true);
  });

  it('takes the newer card data and keeps the price estimate', async () => {
    table.set('bolt', anEntry('bolt', { fallbackPrices: { usd: '1.00', eur: null } }));
    const card = makeCard({ id: 'bolt', name: 'Renamed' });
    await mergeEntries([anEntry('bolt', { card })]);
    expect(table.get('bolt')).toMatchObject({ name: 'Renamed', card, fallbackPrices: { usd: '1.00', eur: null } });
  });

  it('stores no row for a card neither owned nor wished', async () => {
    await mergeEntries([anEntry('bolt', { quantity: 0 })]);
    expect(table.size).toBe(0);
  });
});

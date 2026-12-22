import { describe, expect, it, vi } from 'vitest';

const DECKS = [
  { id: 'old', createdAt: '2026-11-01' },
  { id: 'edited', createdAt: '2026-11-02' },
  { id: 'new', createdAt: '2026-12-10' }
];
const VERSIONS = [
  { deckId: 'edited', createdAt: '2026-12-09' },
  { deckId: 'edited', createdAt: '2026-12-11' },
  // A deck changed and then deleted: there is nothing of it left to save.
  { deckId: 'deleted', createdAt: '2026-12-11' }
];
const CARDS = [{ updatedAt: '2026-11-01' }, { updatedAt: '2026-12-12' }];

const table = vi.hoisted(() => (rows: () => Record<string, string>[]) => {
  const collection = (found: Record<string, string>[]) => ({
    primaryKeys: async () => found.map((row) => row.id),
    toArray: async () => found,
    count: async () => found.length
  });
  return {
    count: async () => rows().length,
    toCollection: () => collection(rows()),
    where: (field: string) => ({ above: (since: string) => collection(rows().filter((row) => row[field] > since)) })
  };
});
vi.mock('../../db/database', () => ({
  db: { decks: table(() => DECKS), deckVersions: table(() => VERSIONS), collection: table(() => CARDS) }
}));

const { countChangesSince } = await import('../useUnsavedChanges');

describe('countChangesSince', () => {
  it('counts everything when there was never a backup', async () => {
    expect(await countChangesSince(null)).toEqual({ decks: 3, cards: 2 });
  });

  it('counts decks created or edited since, each once, and the cards that changed', async () => {
    expect(await countChangesSince('2026-12-01')).toEqual({ decks: 2, cards: 1 });
  });
});

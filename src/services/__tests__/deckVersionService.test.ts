import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Deck, DeckVersion } from '../../types/Deck';
import { DeckFormatType } from '../../types/enums';
import { makeCard } from '../../test/factories';

const versions = vi.hoisted(() => new Map<string, DeckVersion>());

vi.mock('../../db/database', () => ({
  db: {
    deckVersions: {
      add: async (row: DeckVersion) => versions.set(row.id, row),
      update: async (id: string, change: Partial<DeckVersion>) =>
        versions.set(id, { ...(versions.get(id) as DeckVersion), ...change }),
      delete: async (id: string) => versions.delete(id),
      bulkDelete: async (ids: string[]) => ids.forEach((id) => versions.delete(id)),
      where: () => ({
        equals: (deckId: string) => ({
          toArray: async () => [...versions.values()].filter((row) => row.deckId === deckId)
        })
      })
    }
  }
}));

import { listDeckVersions, saveDeckSnapshot, saveNamedVersion } from '../deckVersionService';

const deckWith = (...names: string[]) =>
  ({
    id: 'd1',
    name: 'Burn',
    format: DeckFormatType.MODERN,
    cards: names.map((name) => makeCard({ name }))
  }) as Deck;

describe('named deck versions', () => {
  beforeEach(() => {
    versions.clear();
    vi.useFakeTimers({ now: new Date('2026-12-01T10:00:00Z') });
    return () => vi.useRealTimers();
  });

  it('keeps a named version when the unnamed ones after it push the oldest out', async () => {
    await saveDeckSnapshot(deckWith('Lightning Bolt'), 'Before the tournament');
    for (let i = 0; i < 30; i++) {
      vi.advanceTimersByTime(60_000);
      await saveDeckSnapshot(deckWith('Lightning Bolt', `Card ${i}`));
    }
    const stored = await listDeckVersions('d1');
    expect(stored).toHaveLength(21);
    expect(stored.at(-1)?.label).toBe('Before the tournament');
  });

  it('names the last version instead of storing an equal one', async () => {
    await saveDeckSnapshot(deckWith('Lightning Bolt'));
    expect(await saveNamedVersion(deckWith('Lightning Bolt'), 'Final')).toBe(true);
    expect((await listDeckVersions('d1')).map((row) => row.label)).toEqual(['Final']);
  });

  it('has nothing to do without a name when nothing changed', async () => {
    await saveDeckSnapshot(deckWith('Lightning Bolt'));
    expect(await saveNamedVersion(deckWith('Lightning Bolt'), '')).toBe(false);
    expect(versions.size).toBe(1);
  });
});

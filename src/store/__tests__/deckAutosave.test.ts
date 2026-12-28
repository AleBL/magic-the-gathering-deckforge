import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Deck } from '../../types/Deck';

// IndexedDB is not available under jsdom: the decks table is a Map, and the version service
// keeps its snapshots in an array with the same "skip when unchanged" rule as the real one.
const stored = new Map<string, Deck>();
const snapshots: Deck[] = [];

vi.mock('../../db/database', () => ({
  db: {
    transaction: vi.fn(async (_mode: string, _decks: unknown, _versions: unknown, scope: () => Promise<unknown>) =>
      scope()
    ),
    decks: {
      get: vi.fn(async (id: string) => stored.get(id)),
      put: vi.fn(async (deck: Deck) => {
        stored.set(deck.id, deck);
      })
    }
  }
}));

vi.mock('../../services/deckVersionService', () => ({
  saveDeckSnapshotIfChanged: vi.fn(async (deck: Deck) => {
    const last = snapshots.at(-1);
    if (last && JSON.stringify(last.cards) === JSON.stringify(deck.cards)) return null;
    snapshots.push(deck);
    return deck;
  })
}));

vi.mock('../../services/storagePersistence', () => ({ requestPersistenceOnce: vi.fn(async () => undefined) }));

import { db } from '../../db/database';
import i18n from '../../plugins/i18n';
import { makeCard } from '../../test/factories';
import {
  baseRevision,
  discardDeckWrite,
  flushDeckWrite,
  hasUnsavedChanges,
  resetDeckAutosave,
  scheduleDeckWrite,
  snapshotDeck,
  useAutosaveStatus,
  WorkingDeck
} from '../deckAutosave';

const working = (overrides: Partial<WorkingDeck> = {}): WorkingDeck => ({
  id: 'deck-1',
  name: 'Burn',
  format: 'modern',
  cards: [makeCard({ name: 'Lightning Bolt' })],
  relatedTokens: [],
  ...overrides
});

const status = () => useAutosaveStatus.getState().status;

describe('deckAutosave', () => {
  beforeEach(() => {
    stored.clear();
    snapshots.length = 0;
    resetDeckAutosave();
    vi.mocked(db.decks.put).mockClear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('folds quick changes into one write of the latest copy', async () => {
    scheduleDeckWrite(working({ name: 'Burn v1' }));
    scheduleDeckWrite(working({ name: 'Burn v2' }));
    expect(status()).toBe('saving');

    await vi.runAllTimersAsync();

    expect(db.decks.put).toHaveBeenCalledTimes(1);
    expect(stored.get('deck-1')?.name).toBe('Burn v2');
    expect(status()).toBe('saved');
  });

  // The editor owns the list, the name, the format and the notes; the library owns the rest.
  it('keeps the cover, the tags and the created date of the stored deck', async () => {
    stored.set('deck-1', {
      ...working(),
      coverCardId: 'cover',
      tags: ['aggro'],
      createdAt: '2026-01-01T00:00:00.000Z'
    });

    scheduleDeckWrite(working({ cards: [] }));
    await flushDeckWrite();

    expect(stored.get('deck-1')).toMatchObject({
      coverCardId: 'cover',
      tags: ['aggro'],
      createdAt: '2026-01-01T00:00:00.000Z',
      cards: []
    });
  });

  it('names a deck that has no name yet', async () => {
    scheduleDeckWrite(working({ name: '   ' }));
    await flushDeckWrite();

    expect(stored.get('deck-1')?.name).toBe(i18n.t('deck.unnamedDeck'));
  });

  it('does not bring back a deck deleted while its write was waiting', async () => {
    scheduleDeckWrite(working());
    discardDeckWrite('deck-1');

    await vi.runAllTimersAsync();
    await flushDeckWrite();

    expect(db.decks.put).not.toHaveBeenCalled();
    expect(stored.has('deck-1')).toBe(false);
  });

  it('snapshots the deck only after its waiting write lands, and skips an unchanged one', async () => {
    stored.set('deck-1', { ...working(), cards: [], createdAt: '2026-01-01T00:00:00.000Z' });
    scheduleDeckWrite(working());

    expect(await snapshotDeck('deck-1')).toBe(true);
    expect(snapshots.at(-1)?.cards).toHaveLength(1);

    expect(await snapshotDeck('deck-1')).toBe(false);
  });

  it('keeps the version another window wrote in the history before writing over it', async () => {
    scheduleDeckWrite(working());
    await flushDeckWrite();
    expect(snapshots).toHaveLength(0);

    const theirs = [makeCard({ name: 'Lightning Bolt' }), makeCard({ name: 'Lava Spike' })];
    stored.set('deck-1', { ...stored.get('deck-1')!, cards: theirs, revision: 'from-another-window' });
    scheduleDeckWrite(working({ cards: [] }));
    await flushDeckWrite();

    expect(snapshots.map((deck) => deck.cards)).toEqual([theirs]);
    expect(stored.get('deck-1')?.cards).toEqual([]);
  });

  it('holds the changes as unsaved until they land, and after a failed write', async () => {
    scheduleDeckWrite(working());
    expect(hasUnsavedChanges()).toBe(true);
    await flushDeckWrite();
    expect(hasUnsavedChanges()).toBe(false);
    expect(baseRevision('deck-1')).toBe(stored.get('deck-1')?.revision);

    vi.mocked(db.decks.put).mockRejectedValueOnce(new Error('quota exceeded'));
    scheduleDeckWrite(working({ cards: [] }));
    await flushDeckWrite();
    expect(hasUnsavedChanges()).toBe(true);
  });

  it('says so when a write fails', async () => {
    vi.mocked(db.decks.put).mockRejectedValueOnce(new Error('quota exceeded'));

    scheduleDeckWrite(working());
    await flushDeckWrite();

    expect(status()).toBe('error');
  });
});

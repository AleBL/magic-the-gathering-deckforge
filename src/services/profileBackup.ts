import { db } from '../db/database';
import { STORAGE_KEYS, StorageKey } from '../constants/storage';
import { Deck, DeckVersion, MatchRecord } from '../types/Deck';
import { CollectionEntry } from '../types/Collection';
import { newId } from '../utils/id';
import { logger } from '../utils/logger';
import { withPrintingIds } from '../utils/deckEntry';

// There is no backend: decks, collection and version history live in one IndexedDB on one
// machine, and the per-deck JSON and collection CSV exports carry neither settings nor
// history. The envelope is versioned so a future schema can migrate an old file, not reject it.

export const BACKUP_FORMAT = 'mtg-deckforge-backup';
// v2 adds the match log; v1 files restore with an empty one.
export const BACKUP_VERSION = 2;

export interface ProfileBackup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  decks: Deck[];
  collection: CollectionEntry[];
  deckVersions: DeckVersion[];
  matches: MatchRecord[];
  settings: Partial<Record<StorageKey, string>>;
}

/**
 * `merge` never lowers a count, deletes anything or touches the preferences; `replace` swaps the
 * profile wholesale.
 */
export type RestoreMode = 'merge' | 'replace';

export interface RestoreSummary {
  decks: number;
  collection: number;
  deckVersions: number;
  matches: number;
  /** Preferences the browser had no room for. The rest of the profile is already in place. */
  lostSettings: number;
}

// The open deck is saved with the others. Its working copy stays out: an old one brought back
// by a restore would be written over the deck at the next start.
const DEVICE_KEYS: StorageKey[] = [
  STORAGE_KEYS.lastBackup,
  STORAGE_KEYS.backupSnooze,
  STORAGE_KEYS.cardsRefreshed,
  STORAGE_KEYS.updateAnnounced,
  STORAGE_KEYS.draftDeck
];
const PROFILE_KEYS = Object.values(STORAGE_KEYS).filter((key) => !DEVICE_KEYS.includes(key));

function readSettings(): Partial<Record<StorageKey, string>> {
  const settings: Partial<Record<StorageKey, string>> = {};
  for (const key of PROFILE_KEYS) {
    const value = window.localStorage.getItem(key);
    if (value !== null) settings[key] = value;
  }
  return settings;
}

export async function createProfileBackup(): Promise<ProfileBackup> {
  const [decks, collection, deckVersions, matches] = await Promise.all([
    db.decks.toArray(),
    db.collection.toArray(),
    db.deckVersions.toArray(),
    db.matches.toArray()
  ]);

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    decks,
    collection,
    deckVersions,
    matches,
    settings: readSettings()
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Returns null rather than a partial backup: restoring half a profile over a live one is
 * the failure this whole feature exists to prevent.
 */
export function parseProfileBackup(content: string): ProfileBackup | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }

  if (!isRecord(parsed)) return null;
  if (parsed.format !== BACKUP_FORMAT) return null;
  // Newer files may carry fields this build cannot honour; refuse rather than drop them.
  if (typeof parsed.version !== 'number' || parsed.version > BACKUP_VERSION) return null;
  if (!Array.isArray(parsed.decks) || !Array.isArray(parsed.collection) || !Array.isArray(parsed.deckVersions)) {
    return null;
  }

  const decks = parsed.decks as Deck[];
  if (decks.some((deck) => !isRecord(deck) || typeof deck.name !== 'string' || !Array.isArray(deck.cards))) return null;

  const collection = parsed.collection as CollectionEntry[];
  if (collection.some((entry) => !isRecord(entry) || typeof entry.id !== 'string')) return null;

  return {
    format: BACKUP_FORMAT,
    version: parsed.version,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    // A backup taken before the v5 repair still carries suffixed card ids; restoring it
    // as-is would bring them back after the database upgrade already ran.
    decks: decks.map((deck) => ({ ...deck, cards: withPrintingIds(deck.cards) })),
    collection,
    deckVersions: (parsed.deckVersions as DeckVersion[]).map((version) =>
      Array.isArray(version?.cards) ? { ...version, cards: withPrintingIds(version.cards) } : version
    ),
    matches: Array.isArray(parsed.matches)
      ? (parsed.matches as MatchRecord[]).filter((match) => isRecord(match) && typeof match.deckId === 'string')
      : [],
    settings: isRecord(parsed.settings) ? (parsed.settings as Partial<Record<StorageKey, string>>) : {}
  };
}

export function serializeProfileBackup(backup: ProfileBackup): string {
  return JSON.stringify(backup, null, 2);
}

/** Returns how many could not be written. */
function applySettings(settings: Partial<Record<StorageKey, string>>): number {
  const owned = new Set<string>(PROFILE_KEYS);
  let lost = 0;
  for (const [key, value] of Object.entries(settings)) {
    // Only keys this build owns: a backup is not a channel for writing arbitrary storage.
    if (!owned.has(key) || typeof value !== 'string') continue;
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      logger.error('Failed to restore a preference:', error);
      lost += 1;
    }
  }
  return lost;
}

// One Dexie transaction across all three tables, so a failure part-way rolls back instead of
// leaving a half-written profile. `merge` reissues deck ids so nothing saved is overwritten,
// remaps snapshots onto the new ids, and keeps the higher quantity for a printing already
// owned, which is what makes restoring the same file twice a no-op.
export async function restoreProfileBackup(backup: ProfileBackup, mode: RestoreMode): Promise<RestoreSummary> {
  const summary = await db.transaction('rw', [db.decks, db.collection, db.deckVersions, db.matches], async () => {
    if (mode === 'replace') {
      await Promise.all([db.decks.clear(), db.collection.clear(), db.deckVersions.clear(), db.matches.clear()]);
      await Promise.all([
        db.decks.bulkPut(backup.decks),
        db.collection.bulkPut(backup.collection),
        db.deckVersions.bulkPut(backup.deckVersions),
        db.matches.bulkPut(backup.matches)
      ]);
      return {
        decks: backup.decks.length,
        collection: backup.collection.length,
        deckVersions: backup.deckVersions.length,
        matches: backup.matches.length
      };
    }

    // `Date.now() + index` reissued ids in the same numeric space legacy decks were created
    // in, so restoring could land on the id of a deck saved in that same millisecond and
    // overwrite it on `put` — the merge mode exists precisely to never do that.
    const deckIdByOldId = new Map<string, string>();
    const decks = backup.decks.map((deck) => {
      const id = newId();
      deckIdByOldId.set(deck.id, id);
      return { ...deck, id };
    });

    // A snapshot pointing at the id it had in the old profile would be orphaned history.
    const deckVersions = backup.deckVersions.map((version) => ({
      ...version,
      id: newId(),
      deckId: deckIdByOldId.get(version.deckId) ?? version.deckId
    }));

    // Logged games follow their deck onto its new id, like the snapshots above.
    const matches = backup.matches.map((match) => ({
      ...match,
      id: newId(),
      deckId: deckIdByOldId.get(match.deckId) ?? match.deckId
    }));

    const existing = await db.collection.bulkGet(backup.collection.map((entry) => entry.id));
    const collection = backup.collection.map((entry, index) => {
      const current = existing[index];
      if (!current) return entry;
      return {
        ...current,
        quantity: Math.max(current.quantity, entry.quantity),
        wishlist: current.wishlist || entry.wishlist
      };
    });

    await Promise.all([
      db.decks.bulkPut(decks),
      db.collection.bulkPut(collection),
      db.deckVersions.bulkPut(deckVersions),
      db.matches.bulkPut(matches)
    ]);

    return {
      decks: decks.length,
      collection: collection.length,
      deckVersions: deckVersions.length,
      matches: matches.length
    };
  });

  // The cards that came back are as old as the file.
  window.localStorage.removeItem(STORAGE_KEYS.cardsRefreshed);

  // Outside the transaction: localStorage is not part of it, and a failed Dexie write
  // must not leave settings from a backup that was rolled back.
  return { ...summary, lostSettings: mode === 'replace' ? applySettings(backup.settings) : 0 };
}

import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';

/** How many decks and collection entries changed after `since`, or all of them with no date. */
export async function countChangesSince(since: string | null): Promise<{ decks: number; cards: number }> {
  if (!since) return { decks: await db.decks.count(), cards: await db.collection.count() };

  const [created, versions, cards, all] = await Promise.all([
    db.decks.where('createdAt').above(since).primaryKeys(),
    // A deck carries no date of its own last change; every editing session leaves a version.
    db.deckVersions.where('createdAt').above(since).toArray(),
    db.collection.where('updatedAt').above(since).count(),
    db.decks.toCollection().primaryKeys()
  ]);
  const changed = new Set([...created, ...versions.map((version) => version.deckId)]);
  return { decks: all.filter((id) => changed.has(id)).length, cards };
}

/** What this device holds that its last backup does not. Undefined until the first count. */
export const useUnsavedChanges = (since: string | null) => useLiveQuery(() => countChangesSince(since), [since]);

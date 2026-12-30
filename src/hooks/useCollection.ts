import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { CollectionEntry } from '../types/Collection';
import { computeCollectionSummary } from '../utils/collectionMath';
import { useCollectionSettings } from '../store/useCollectionSettings';

export type CollectionView = 'owned' | 'wishlist';

/** Stable fallback while useLiveQuery resolves; a fresh `[]` would invalidate both memos. */
const NO_ENTRIES: CollectionEntry[] = [];

export function useCollection(view: CollectionView) {
  // `useLiveQuery` answers undefined until IndexedDB replies. Collapsing that to an empty
  // array made "loading" indistinguishable from "you own nothing", and a full collection
  // greeted its owner with the empty state on every visit, so report the difference.
  const liveEntries = useLiveQuery(() => db.collection.orderBy('name').toArray(), []);
  const entries = liveEntries ?? NO_ENTRIES;
  const isLoading = liveEntries === undefined;
  const currency = useCollectionSettings((state) => state.currency);

  const summary = useMemo(() => computeCollectionSummary(entries, currency), [entries, currency]);

  const visibleEntries = useMemo<CollectionEntry[]>(
    () => entries.filter((entry) => (view === 'wishlist' ? entry.wishlist : entry.quantity > 0)),
    [entries, view]
  );

  return { entries, visibleEntries, summary, currency, isLoading };
}

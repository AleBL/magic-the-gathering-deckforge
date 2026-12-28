import { localizedCardName } from '../utils/cardFaces';
import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { db } from '../db/database';
import { Card } from '../types/Card';
import {
  acquireWished,
  decrementOwned,
  incrementOwned,
  setOwnedQuantity,
  toggleWishlist
} from '../services/collectionService';
import { dispatchToast } from '../utils/toastHelper';

/**
 * Scoped to one card, on a targeted live query, so a card re-renders when its own entry
 * changes rather than on every collection mutation. Each mutation confirms itself with a
 * toast, since the controls are small overlay buttons with no state of their own to show.
 */
export function useCardCollection(card: Card) {
  const { t } = useTranslation();

  // One query, both answers. Keyed on the indexed `oracleId` so the siblings come back with
  // the entry itself: a second lookup per card would double the reads the collection grid
  // already makes, for a number derived from rows this query has in hand.
  const siblings = useLiveQuery(async () => {
    if (!card.oracle_id) {
      const own = await db.collection.get(card.id);
      return own ? [own] : [];
    }
    return db.collection.where('oracleId').equals(card.oracle_id).toArray();
  }, [card.id, card.oracle_id]);

  const entry = siblings?.find((row) => row.id === card.id);
  /** Copies of this card across every edition — what the search filter means by "owned". */
  const totalOwned = (siblings ?? []).reduce((sum, row) => sum + Math.max(0, row.quantity), 0);

  const quantity = entry?.quantity ?? 0;
  const wishlist = entry?.wishlist ?? false;
  const displayName = localizedCardName(card);

  const increment = useCallback(async () => {
    const count = await incrementOwned(card);
    if (count === null) return;
    if (count === 1) {
      dispatchToast(t('collection.addedToCollection', { name: displayName }));
    } else {
      dispatchToast(t('collection.copiesUpdated', { name: displayName, count }), 'info');
    }
  }, [card, displayName, t]);

  const decrement = useCallback(async () => {
    if (quantity === 0) return;
    const count = await decrementOwned(card);
    if (count === null) return;
    if (count === 0) {
      dispatchToast(t('collection.removedFromCollection', { name: displayName }), 'info');
    } else {
      dispatchToast(t('collection.copiesUpdated', { name: displayName, count }), 'info');
    }
  }, [card, quantity, displayName, t]);

  const setQuantity = useCallback((next: number) => setOwnedQuantity(card, next), [card]);

  const toggleWish = useCallback(async () => {
    if ((await toggleWishlist(card)) === null) return;
    dispatchToast(
      wishlist
        ? t('collection.removedFromWishlist', { name: displayName })
        : t('collection.addedToWishlist', { name: displayName }),
      wishlist ? 'info' : 'success'
    );
  }, [card, wishlist, displayName, t]);

  const acquire = useCallback(async () => {
    if ((await acquireWished(card)) === null) return;
    dispatchToast(t('collection.addedToCollection', { name: displayName }), 'success', {
      label: t('common.undo'),
      onClick: () => void acquireWished(card, true)
    });
  }, [card, displayName, t]);

  return { acquire, quantity, totalOwned, wishlist, increment, decrement, setQuantity, toggleWishlist: toggleWish };
}

import i18n from '../plugins/i18n';
import { logger } from '../utils/logger';
import { dispatchToast } from '../utils/toastHelper';
import { db } from '../db/database';
import { Card } from '../types/Card';
import { CollectionEntry } from '../types/Collection';
import { scryfallPrintingUrl } from '../constants/urls';
import { needsEnglishPrice } from './printingPrices';

const buildEntry = (card: Card, overrides: Partial<CollectionEntry> = {}): CollectionEntry => ({
  id: card.id,
  oracleId: card.oracle_id,
  name: card.name,
  set: card.set,
  rarity: card.rarity,
  quantity: 0,
  wishlist: false,
  card,
  updatedAt: new Date().toISOString(),
  ...overrides
});

/** A row with no copies and no wishlist flag is deleted rather than stored as zeroes. */
const persist = async (entry: CollectionEntry): Promise<void> => {
  if (entry.quantity <= 0 && !entry.wishlist) {
    await db.collection.delete(entry.id);
    return;
  }
  await db.collection.put({ ...entry, updatedAt: new Date().toISOString() });
};

// Non-English printings usually carry no Scryfall price, so the English printing of the same
// set and collector number is fetched once as an estimate. Fire-and-forget on purpose: a
// failure leaves `fallbackPrices` undefined, which is what allows a later retry.
const enrichPriceFallback = async (cardId: string): Promise<void> => {
  try {
    const entry = await db.collection.get(cardId);
    if (!entry || entry.fallbackPrices !== undefined || !needsEnglishPrice(entry.card)) return;

    // Both parts address the printing, so without either one there is nothing to ask for:
    // the URL would carry the literal string "undefined" and come back 404.
    const { set, collector_number: collectorNumber } = entry.card;
    if (!set || !collectorNumber) return;

    const response = await fetch(scryfallPrintingUrl(set, collectorNumber));
    const prices = response.ok ? (((await response.json()) as Card).prices ?? null) : null;

    await db.collection.update(cardId, {
      fallbackPrices: prices ? { usd: prices.usd ?? null, eur: prices.eur ?? null } : null
    });
  } catch (error) {
    logger.error('Failed to fetch English price fallback:', error);
  }
};

/**
 * Changes one card's row and resolves to the copies it holds now, or to null, with a notice,
 * when the row could not be written. Reading and writing share one transaction: taps faster
 * than a write each used to read the same count, and only the last one was kept.
 */
const changeEntry = async (
  card: Card,
  change: (entry: CollectionEntry) => Partial<CollectionEntry>
): Promise<number | null> => {
  try {
    const quantity = await db.transaction('rw', db.collection, async () => {
      const base = (await db.collection.get(card.id)) ?? buildEntry(card);
      const next = { ...base, card, name: card.name, ...change(base) };
      next.quantity = Math.max(0, Math.floor(next.quantity));
      await persist(next);
      return next.quantity;
    });
    void enrichPriceFallback(card.id);
    return quantity;
  } catch (error) {
    logger.error('Failed to save the collection:', error);
    dispatchToast(i18n.t('collection.saveError'), 'error');
    return null;
  }
};

export const setOwnedQuantity = (card: Card, quantity: number) => changeEntry(card, () => ({ quantity }));

export const incrementOwned = (card: Card, delta = 1) =>
  changeEntry(card, (entry) => ({ quantity: entry.quantity + delta }));

export const decrementOwned = (card: Card) => incrementOwned(card, -1);

export const toggleWishlist = (card: Card) => changeEntry(card, (entry) => ({ wishlist: !entry.wishlist }));

/** A wished card arrived: one copy more, and off the wishlist. */
export const acquireWished = (card: Card, undo = false) =>
  changeEntry(card, (entry) => ({ quantity: entry.quantity + (undo ? -1 : 1), wishlist: !entry.wishlist }));

// Quantities are summed and wishlist flags OR-ed, so an import can never silently discard
// copies the collection already had.
export const mergeEntries = async (entries: CollectionEntry[]): Promise<void> => {
  await db.transaction('rw', db.collection, async () => {
    for (const incoming of entries) {
      const existing = await db.collection.get(incoming.id);
      if (existing) {
        await persist({
          ...existing,
          card: incoming.card,
          name: incoming.card.name,
          quantity: existing.quantity + incoming.quantity,
          wishlist: existing.wishlist || incoming.wishlist
        });
      } else {
        await persist(incoming);
      }
    }
  });
};

export const clearCollection = async (): Promise<void> => {
  await db.collection.clear();
};

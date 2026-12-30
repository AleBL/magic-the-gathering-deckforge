import { SCRYFALL_API } from '../constants/urls';
import { STORAGE_KEYS } from '../constants/storage';
import { db } from '../db/database';
import { Card } from '../types/Card';
import { newId } from '../utils/id';
import { logger } from '../utils/logger';
import { knownEnglishPrices, loadEnglishPrices, needsEnglishPrice } from './printingPrices';
import { createPacer, fetchWithRateLimitRetry, PacingOptions } from './scryfallPacing';

/** Scryfall works its prices out once a day. */
const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH_SIZE = 75;
/** One id of another shape and Scryfall refuses the whole batch. */
const SCRYFALL_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** What changes about a printing after it was saved. */
type CurrentData = Pick<Card, 'prices' | 'legalities'>;

/** When every saved card was last brought up to date, or null when it never was. */
export const lastCardRefresh = (): string | null => window.localStorage.getItem(STORAGE_KEYS.cardsRefreshed);

/** Null when Scryfall did not answer for all of them. */
async function fetchCurrentData(ids: string[], pacing?: PacingOptions): Promise<Map<string, CurrentData> | null> {
  const current = new Map<string, CurrentData>();
  const pacer = createPacer(pacing);
  for (let start = 0; start < ids.length; start += BATCH_SIZE) {
    const response = await fetchWithRateLimitRetry(pacer, SCRYFALL_API.cardsCollection, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifiers: ids.slice(start, start + BATCH_SIZE).map((id) => ({ id })) })
    });
    if (!response.ok) return null;
    const { data } = (await response.json()) as { data?: Card[] };
    for (const { id, prices, legalities } of data ?? []) current.set(id, { prices, legalities });
  }
  return current;
}

/**
 * Brings the prices and the legality of every saved card up to date, at most once a day. Both
 * were kept as they were on the day a card was added, so a card banned since still passed as
 * legal. Best effort: with no answer nothing is written, and the next start asks again.
 */
export async function refreshSavedCards(pacing?: PacingOptions): Promise<void> {
  const last = lastCardRefresh();
  if (!navigator.onLine || (last && Date.now() - Date.parse(last) < DAY_MS)) return;

  try {
    const [decks, collection] = await Promise.all([db.decks.toArray(), db.collection.toArray()]);
    const saved = [...decks.flatMap((deck) => deck.cards), ...collection.map((entry) => entry.card)];
    const ids = [...new Set(saved.map((card) => card.id))].filter((id) => SCRYFALL_ID.test(id));
    if (ids.length === 0) return;

    const current = await fetchCurrentData(ids, pacing);
    if (!current) return;

    const upToDate = (card: Card): Card => {
      const data = current.get(card.id);
      const isSame =
        !data || JSON.stringify([data.prices, data.legalities]) === JSON.stringify([card.prices, card.legalities]);
      return isSame ? card : { ...card, ...data };
    };
    await loadEnglishPrices(
      collection.map((entry) => upToDate(entry.card)),
      pacing
    );

    // Read again inside the transaction: the reader may have changed a deck meanwhile.
    // Returning false leaves the record as it is.
    await db.transaction('rw', db.decks, db.collection, async () => {
      await db.decks.toCollection().modify((deck) => {
        const cards = deck.cards.map(upToDate);
        if (cards.every((card, index) => card === deck.cards[index])) return false;
        // A new revision, so the editor picks the deck up if it is open there.
        Object.assign(deck, { cards, revision: newId() });
        return true;
      });
      await db.collection.toCollection().modify((entry) => {
        const card = upToDate(entry.card);
        const english = needsEnglishPrice(card) ? knownEnglishPrices(card) : undefined;
        const isSamePrice =
          english === undefined || JSON.stringify(english) === JSON.stringify(entry.fallbackPrices ?? null);
        if (card === entry.card && isSamePrice) return false;
        Object.assign(entry, { card }, english === undefined ? {} : { fallbackPrices: english });
        return true;
      });
    });
    window.localStorage.setItem(STORAGE_KEYS.cardsRefreshed, new Date().toISOString());
  } catch (error) {
    logger.error('Failed to refresh the saved cards:', error);
  }
}

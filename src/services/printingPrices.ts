import { SCRYFALL_API } from '../constants/urls';
import { Card } from '../types/Card';
import { logger } from '../utils/logger';
import { createPacer, pacedFetch, PacingOptions } from './scryfallPacing';

/** What the English printing of the same set and collector number costs. */
export interface EnglishPrices {
  usd: string | null;
  eur: string | null;
}

/** `/cards/collection` takes at most this many identifiers per request. */
const BATCH_SIZE = 75;

/** Printings already asked about this session; `null` when Scryfall has no English printing. */
const cache = new Map<string, EnglishPrices | null>();

const printingKey = (set: string, collectorNumber: string) => `${set.toLowerCase()}|${collectorNumber}`;

/**
 * Non-English printings usually carry no Scryfall price at all, so a Portuguese result would
 * read "no price" next to its English twin that has one. The English printing of the same set
 * and collector number stands in, as an estimate.
 */
export const needsEnglishPrice = (card: Card): boolean =>
  !card.prices?.usd && !card.prices?.eur && !!card.set && !!card.collector_number && (card.lang ?? 'en') !== 'en';

/** The English price already known for a card: `undefined` while it has not been asked for. */
export const knownEnglishPrices = (card: Card): EnglishPrices | null | undefined =>
  card.set && card.collector_number ? cache.get(printingKey(card.set, card.collector_number)) : undefined;

interface CollectionResponse {
  data?: Card[];
  not_found?: Array<{ set?: string; collector_number?: string }>;
}

/**
 * Asks Scryfall once for every printing in `cards` that needs an English price and has not been
 * asked for yet, in batches of 75, one request after another. A failed batch is left out of the
 * cache, so a later page asks for it again.
 */
export async function loadEnglishPrices(cards: Card[], pacing: PacingOptions = {}): Promise<void> {
  const wanted = new Map<string, { set: string; collector_number: string }>();
  for (const card of cards) {
    if (!needsEnglishPrice(card) || !card.set || !card.collector_number) continue;
    const key = printingKey(card.set, card.collector_number);
    if (!cache.has(key)) wanted.set(key, { set: card.set, collector_number: card.collector_number });
  }

  const identifiers = [...wanted.values()];
  const pacer = createPacer(pacing);
  for (let start = 0; start < identifiers.length; start += BATCH_SIZE) {
    const batch = identifiers.slice(start, start + BATCH_SIZE);
    try {
      const response = await pacedFetch(pacer, SCRYFALL_API.cardsCollection, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifiers: batch })
      });
      if (!response.ok) return;
      const json = (await response.json()) as CollectionResponse;
      for (const printing of json.data ?? []) {
        if (!printing.set || !printing.collector_number) continue;
        cache.set(printingKey(printing.set, printing.collector_number), {
          usd: printing.prices?.usd ?? null,
          eur: printing.prices?.eur ?? null
        });
      }
      // Asked and answered "no such printing": remembered as no price, never asked again.
      for (const identifier of batch) {
        const key = printingKey(identifier.set, identifier.collector_number);
        if (!cache.has(key)) cache.set(key, null);
      }
    } catch (error) {
      logger.error('Failed to fetch English prices for search results:', error);
      return;
    }
  }
}

/** Test seam: forget every price asked for. */
export const clearEnglishPriceCache = () => cache.clear();

import { Card } from '../types/Card';
import { buildSuggestionQuery } from '../utils/deckSuggestions';
import { logger } from '../utils/logger';
import { pacedFetch, searchLine } from './scryfallPacing';
import { scryfallSearchUrl } from '../constants/urls';

/** Ordered by EDHREC popularity, and never a card the deck already holds. */
export async function fetchDeckSuggestions(cards: Card[], format?: string, limit = 24): Promise<Card[]> {
  const query = buildSuggestionQuery(cards, format);
  const url = scryfallSearchUrl(query, { order: 'edhrec', unique: 'cards' });

  try {
    const res = await pacedFetch(searchLine, url);
    // 404 is Scryfall's "no card matches"; anything else is a failure the window has to name.
    if (res.status === 404) return [];
    if (!res.ok) throw new Error(`Scryfall answered ${res.status}`);
    const data = (await res.json()) as { data?: Card[] };
    const existing = new Set(cards.map((c) => c.name));
    return (data.data ?? []).filter((c) => !existing.has(c.name)).slice(0, limit);
  } catch (error) {
    logger.error('Failed to fetch deck suggestions:', error);
    throw error;
  }
}

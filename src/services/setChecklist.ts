import { Card } from '../types/Card';
import { scryfallSearchUrl } from '../constants/urls';
import { createPacer, fetchWithRateLimitRetry } from './scryfallPacing';
import { logger } from '../utils/logger';

interface SearchPage {
  data?: Card[];
  has_more?: boolean;
  next_page?: string;
}

const bySet = new Map<string, Card[]>();

/**
 * Every printing in a set, in collector order: the checklist of a set, missing cards included.
 * Null when Scryfall cannot be reached. Asked once per set; a set does not change under you.
 */
export async function fetchSetCards(code: string): Promise<Card[] | null> {
  const known = bySet.get(code);
  if (known) return known;

  const pacer = createPacer();
  const cards: Card[] = [];
  let url: string | null = scryfallSearchUrl(`e:${code}`, { unique: 'prints', order: 'set' });
  try {
    while (url) {
      const response = await fetchWithRateLimitRetry(pacer, url);
      if (!response.ok) return null;
      const page = (await response.json()) as SearchPage;
      cards.push(...(page.data ?? []));
      url = page.has_more && page.next_page ? page.next_page : null;
    }
  } catch (error) {
    logger.error('Failed to fetch the cards of a set:', error);
    return null;
  }
  bySet.set(code, cards);
  return cards;
}

/** Test seam: forget the sets fetched. */
export const clearSetChecklistCache = () => bySet.clear();

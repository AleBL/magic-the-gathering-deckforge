import { Card } from '../types/Card';
import { readRequestError } from './typeGuards';
import { scryfallSearchUrl } from '../constants/urls';
import { searchLine, takeTurn } from '../services/scryfallPacing';

/**
 * One entry per card, preferring the printing in the reader's language. A printing with no
 * `oracle_id` (reversible cards, and anything Scryfall trims) would key every such card under
 * the same `undefined` and collapse them into a single result, so it falls back to its id.
 */
export function deduplicateCards(combined: Card[], targetLang: string): Card[] {
  const cleanLang = (targetLang || 'en').split('-')[0].toLowerCase();
  const byCard = new Map<string, Card>();

  combined.forEach((card) => {
    const key = card.oracle_id || card.id;
    const existing = byCard.get(key);
    if (!existing) {
      byCard.set(key, card);
      return;
    }
    const existingIsEnglish = existing.lang === 'en' || !existing.lang;
    if (existingIsEnglish && card.lang === cleanLang) {
      byCard.set(key, card);
    }
  });

  return Array.from(byCard.values());
}

/** Adds the English results the localized search did not already cover. */
export function mergeLanguageResults(preferred: Card[], english: Card[]): Card[] {
  const seen = new Set(preferred.map((card) => card.oracle_id));
  return [...preferred, ...english.filter((card) => !seen.has(card.oracle_id))];
}

/**
 * Which message a failed search should show, or null when the failure is not one the user can
 * act on. Scryfall answers a rate limit and an outage with statuses the SDK sometimes reports
 * as a status and sometimes only inside the message, so both are read.
 */
export type ScryfallSearchErrorKey =
  'search.rateLimited' | 'search.scryfallUnavailable' | 'search.scryfallSlow' | 'search.unreachable' | 'search.error';

/**
 * Names a failure only as far as the evidence goes. A timeout is a slow answer, which can be
 * this machine or the network as much as Scryfall, so it never reads as Scryfall being down.
 */
export function scryfallSearchErrorKey(error: unknown): ScryfallSearchErrorKey | null {
  const { status, message } = readRequestError(error);
  const lowerMessage = message.toLowerCase();

  if (status === 429 || message.includes('429') || message === 'ScryfallRateLimited') return 'search.rateLimited';
  if (status === 504 || message.includes('504') || lowerMessage.includes('timed out')) return 'search.scryfallSlow';
  if (
    status === 503 ||
    message.includes('503') ||
    lowerMessage.includes('offline') ||
    lowerMessage.includes('maintenance')
  ) {
    return 'search.scryfallUnavailable';
  }
  return null;
}

/** True when the browser itself reports no connection, which explains an empty result list. */
export const isBrowserOffline = (): boolean => typeof navigator !== 'undefined' && navigator.onLine === false;

/**
 * The message for a lookup that failed or came back empty, else `fallback`. No connection comes
 * first: nothing was asked, so neither the names, the file nor Scryfall is to blame.
 */
export const lookupErrorKey = (fallback: string, error?: unknown): string =>
  isBrowserOffline() ? 'search.noConnection' : (scryfallSearchErrorKey(error) ?? fallback);

const EXPLAIN_TIMEOUT_MS = 6000;

/**
 * Why a search came back empty, or null when nothing matched. The SDK turns every failed
 * request into an ordinary empty ending, so "no card matches" and "the request never got an
 * answer" arrive as the same event, and the grid told people to fix a query that was fine.
 * One direct request tells them apart: Scryfall answers 404 to a query nothing matches, 400
 * to one it cannot read and 422 to a page past the end, and all of them are real empty
 * results. No answer at all is a failure this side cannot pin on Scryfall, so it says only
 * that card search could not be reached.
 */
export async function explainEmptySearch(query: string, page: number): Promise<ScryfallSearchErrorKey | null> {
  try {
    await takeTurn(searchLine);
    const response = await fetch(scryfallSearchUrl(query, { page: String(page) }), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(EXPLAIN_TIMEOUT_MS)
    });
    if (response.status === 429) return 'search.rateLimited';
    if (response.status >= 400 && response.status < 500) return null;
    if (response.status >= 500) return 'search.scryfallUnavailable';
    // Results now, none a moment ago: the first request failed and a retry will work.
    return 'search.error';
  } catch {
    return 'search.unreachable';
  }
}

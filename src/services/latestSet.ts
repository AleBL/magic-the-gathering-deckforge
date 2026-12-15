import { SCRYFALL_API } from '../constants/urls';
import { logger } from '../utils/logger';

interface ScryfallSet {
  code: string;
  set_type: string;
  released_at?: string;
  digital?: boolean;
  card_count?: number;
}

/** Main sets only: a commander deck, a promo or a token set is not "the newest set". */
const MAIN_SET_TYPES = new Set(['expansion', 'core']);

let cached: string | null = null;

/**
 * The code of the newest paper expansion or core set already released, or null when Scryfall
 * cannot be reached. Scryfall lists sets announced ahead of release too, so the date decides.
 * Asked once per session: the list is long and a new set comes out every few months.
 */
export async function fetchLatestSetCode(today: Date = new Date()): Promise<string | null> {
  if (cached) return cached;
  try {
    const response = await fetch(SCRYFALL_API.sets);
    if (!response.ok) return null;
    const { data } = (await response.json()) as { data?: ScryfallSet[] };
    const day = today.toISOString().slice(0, 10);
    const latest = (data ?? [])
      .filter((set) => MAIN_SET_TYPES.has(set.set_type) && !set.digital && !!set.released_at && set.released_at <= day)
      .sort((a, b) => (b.released_at ?? '').localeCompare(a.released_at ?? ''))[0];
    cached = latest?.code ?? null;
    return cached;
  } catch (error) {
    logger.error('Failed to fetch the newest set:', error);
    return null;
  }
}

let sizes: ReadonlyMap<string, number> | null = null;

/**
 * How many cards each set has, by set code, or null when Scryfall cannot be reached: the
 * denominator of "12 of 280" in the collection. One request for every set, asked once.
 */
export async function fetchSetSizes(): Promise<ReadonlyMap<string, number> | null> {
  if (sizes) return sizes;
  try {
    const response = await fetch(SCRYFALL_API.sets);
    if (!response.ok) return null;
    const { data } = (await response.json()) as { data?: ScryfallSet[] };
    sizes = new Map((data ?? []).filter((set) => set.card_count).map((set) => [set.code, set.card_count ?? 0]));
    return sizes;
  } catch (error) {
    logger.error('Failed to fetch the set sizes:', error);
    return null;
  }
}

/** Test seam: forget the set found and the sizes. */
export const clearLatestSetCache = () => {
  cached = null;
  sizes = null;
};

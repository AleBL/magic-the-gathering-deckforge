const DEFAULT_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 5000;
const MAX_RATE_LIMIT_RETRIES = 2;

// Scryfall takes two a second of search, named, random and collection requests, and closes for
// 30 seconds past that. The other endpoints take ten and do not stand in this line.
const SEARCH_GAP_MS = 500;

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * How long to wait after a 429. `headers.get` returns `null` for an absent header and
 * `Number(null)` is `0`, which is finite: reading the header without the `> 0` test accepted
 * that zero and retried instantly, so the fallback below never applied to the case it exists
 * for. Exported because that is the whole bug, and it is worth pinning in one assertion.
 */
export function retryDelayFor(header: string | null, fallbackMs: number = DEFAULT_RETRY_DELAY_MS): number {
  const seconds = Number(header);
  if (!Number.isFinite(seconds) || seconds <= 0) return fallbackMs;
  return Math.min(seconds * 1000, MAX_RETRY_DELAY_MS);
}

/** A line requests stand in: one at a time, `gapMs` apart. */
export interface RequestPacer {
  gapMs: number;
  retryDelayMs: number;
  nextAllowedAt: number;
  last: Promise<unknown>;
}

/** Pacing knobs. Tests set them to zero; nothing in the app overrides them. */
export interface PacingOptions {
  requestGapMs?: number;
  retryDelayMs?: number;
}

const newPacer = ({
  requestGapMs = SEARCH_GAP_MS,
  retryDelayMs = DEFAULT_RETRY_DELAY_MS
}: PacingOptions = {}): RequestPacer => ({
  gapMs: requestGapMs,
  retryDelayMs,
  nextAllowedAt: 0,
  last: Promise.resolve()
});

/** The one line every search in the app stands in: the limit is Scryfall's, not each screen's. */
export const searchLine = newPacer();

/** The shared line, or one of its own for a test that sets the knobs. */
export const createPacer = (options?: PacingOptions): RequestPacer => (options ? newPacer(options) : searchLine);

/**
 * Waits for a turn in the line. False when `isAbandoned` says the request is no longer wanted: it
 * gives the turn up and whoever is next does not wait for it.
 *
 * The clock is stamped as the turn is given, not when the answer lands: a request that took longer
 * than the gap has already provided the spacing.
 */
export function takeTurn(pacer: RequestPacer, isAbandoned: () => boolean = () => false): Promise<boolean> {
  const turn = pacer.last.then(async () => {
    if (isAbandoned()) return false;
    const waitMs = pacer.nextAllowedAt - Date.now();
    if (waitMs > 0) await sleep(waitMs);
    if (isAbandoned()) return false;
    pacer.nextAllowedAt = Date.now() + pacer.gapMs;
    return true;
  });
  pacer.last = turn;
  return turn;
}

export const pacedFetch = async (pacer: RequestPacer, url: string, init?: RequestInit): Promise<Response> => {
  await takeTurn(pacer);
  return fetch(url, init);
};

/** The most identifiers `/cards/collection` takes in one request. */
export const COLLECTION_BATCH_SIZE = 75;

export type CollectionIdentifier = { id?: string; name?: string; set?: string; collector_number?: string };

export const collectionRequest = (identifiers: CollectionIdentifier[]): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ identifiers })
});

/** A failed answer as the error whose message the import screens tell apart. */
export const scryfallError = (status: number): Error => {
  if (status === 503 || status === 504) return new Error('ScryfallOffline');
  if (status === 429) return new Error('ScryfallRateLimited');
  return new Error('Scryfall API error');
};

/** A paced request that also retries lightly on 429 (rate limit) before giving up. */
export const fetchWithRateLimitRetry = async (
  pacer: RequestPacer,
  url: string,
  init?: RequestInit
): Promise<Response> => {
  for (let attempt = 0; attempt <= MAX_RATE_LIMIT_RETRIES; attempt++) {
    const response = await pacedFetch(pacer, url, init);
    if (response.status !== 429 || attempt === MAX_RATE_LIMIT_RETRIES) return response;
    await sleep(retryDelayFor(response.headers?.get?.('Retry-After') ?? null, pacer.retryDelayMs));
  }

  // Unreachable: the loop always returns within MAX_RATE_LIMIT_RETRIES + 1 iterations.
  throw new Error('ScryfallRateLimited');
};

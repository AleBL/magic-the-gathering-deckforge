import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCard } from '../../test/factories';
import { clearEnglishPriceCache, knownEnglishPrices, loadEnglishPrices, needsEnglishPrice } from '../printingPrices';

const portuguese = (set: string, number: string) =>
  makeCard({ set, collector_number: number, lang: 'pt', prices: { usd: null, eur: null } });

const answer = (data: object[], notFound: object[] = []) =>
  ({ ok: true, json: async () => ({ data, not_found: notFound }) }) as unknown as Response;

describe('English prices for search results', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    clearEnglishPriceCache();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  // An English card, or one with a price of its own, needs nothing; a priceless printing in
  // another language does.
  it('asks only for non-English printings that have no price', () => {
    expect(needsEnglishPrice(portuguese('mh2', '138'))).toBe(true);
    expect(needsEnglishPrice(makeCard({ set: 'mh2', collector_number: '138', lang: 'en' }))).toBe(false);
    expect(
      needsEnglishPrice(makeCard({ set: 'mh2', collector_number: '138', lang: 'pt', prices: { usd: '1.00' } }))
    ).toBe(false);
  });

  it('asks for the English printing of the same set and number, once', async () => {
    const bolt = portuguese('2xm', '141');
    fetchMock.mockResolvedValue(
      answer([{ set: '2xm', collector_number: '141', prices: { usd: '0.85', eur: '0.70' } }])
    );

    await loadEnglishPrices([bolt], { requestGapMs: 0 });
    await loadEnglishPrices([bolt], { requestGapMs: 0 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body).toEqual({ identifiers: [{ set: '2xm', collector_number: '141' }] });
    expect(knownEnglishPrices(bolt)).toEqual({ usd: '0.85', eur: '0.70' });
  });

  // `/cards/collection` takes 75 identifiers at most.
  it('asks in batches of 75', async () => {
    const cards = Array.from({ length: 80 }, (_, index) => portuguese('mh2', String(index + 1)));
    fetchMock.mockResolvedValue(answer([]));

    await loadEnglishPrices(cards, { requestGapMs: 0 });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string).identifiers).toHaveLength(75);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string).identifiers).toHaveLength(5);
  });

  it('remembers a printing Scryfall does not have as no price, and does not ask again', async () => {
    const card = portuguese('xyz', '9');
    fetchMock.mockResolvedValue(answer([], [{ set: 'xyz', collector_number: '9' }]));

    await loadEnglishPrices([card], { requestGapMs: 0 });
    await loadEnglishPrices([card], { requestGapMs: 0 });

    expect(knownEnglishPrices(card)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  // A failed request is not an answer: the next page asks for those printings again.
  it('leaves a failed batch unanswered, so it is asked again later', async () => {
    const card = portuguese('mh2', '138');
    fetchMock.mockRejectedValueOnce(new Error('offline'));

    await loadEnglishPrices([card], { requestGapMs: 0 });

    expect(knownEnglishPrices(card)).toBeUndefined();
    fetchMock.mockResolvedValue(answer([{ set: 'mh2', collector_number: '138', prices: { usd: '38.79', eur: null } }]));
    await loadEnglishPrices([card], { requestGapMs: 0 });
    expect(knownEnglishPrices(card)).toEqual({ usd: '38.79', eur: null });
  });
});

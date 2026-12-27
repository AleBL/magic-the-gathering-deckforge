import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import i18n from '../../../plugins/i18n';
import { makeCard } from '../../../test/factories';
import type { Card } from '../../../types/Card';

const store = vi.hoisted(() => ({ decks: [] as unknown[], collection: [] as unknown[] }));
const explain = vi.hoisted(() => vi.fn());
vi.mock('dexie-react-hooks', () => ({ useLiveQuery: (read: () => unknown) => read() }));
vi.mock('../../../db/database', () => ({
  db: { decks: { toArray: () => store.decks }, collection: { toArray: () => store.collection } }
}));
vi.mock('../../../utils/scryfallSearch', () => ({ explainEmptySearch: explain }));

const { SearchFallback } = await import('../SearchFallback');

const names = (cards: { name: string }[]) => <p data-testid="found">{cards.map((card) => card.name).join(', ')}</p>;
const everything = (cards: Card[]) => cards;
const show = (query: string, onRetry = vi.fn(), narrow = everything) => {
  render(
    <SearchFallback query={query} scryfallQuery={`${query} sort`} narrow={narrow} onRetry={onRetry}>
      {names}
    </SearchFallback>
  );
  return onRetry;
};
// One act per second: each tick sets the next timer.
const wait = async (seconds: number) => {
  for (let second = 0; second < seconds; second += 1) {
    await act(() => vi.advanceTimersByTimeAsync(1000));
  }
};

describe('SearchFallback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    explain.mockReset();
    store.decks = [{ cards: [makeCard({ name: 'Tree Goddess', printed_name: 'Deusa da Árvore' })] }];
    store.collection = [
      { card: makeCard({ name: 'Tree Goddess', printed_name: undefined }) },
      { card: makeCard({ name: 'Shock', printed_name: undefined }) }
    ];
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('looks the name up in the decks and the collection, once per card and without its accents', () => {
    store.collection.reverse();
    show('arvore');
    expect(screen.getByTestId('found')).toHaveTextContent(/^Tree Goddess$/);
  });

  // With a filter and no name, every card of the device used to be listed.
  it('lists only the cards that pass the filters of the search', () => {
    show('', vi.fn(), (cards) => cards.filter((card) => card.name === 'Shock'));
    expect(screen.getByTestId('found')).toHaveTextContent(/^Shock$/);
  });

  it('says so when this device has no such card', () => {
    show('Black Lotus');
    expect(screen.queryByTestId('found')).toBeNull();
    expect(screen.getByText(i18n.t('search.onThisDeviceNone'))).toBeInTheDocument();
  });

  it('asks again after half a minute and searches again only once Scryfall answers', async () => {
    explain.mockResolvedValueOnce('search.rateLimited').mockResolvedValueOnce('search.error');
    const onRetry = show('shock');

    await wait(31);
    expect(explain).toHaveBeenCalledWith('shock sort', 1);
    expect(onRetry).not.toHaveBeenCalled();
    expect(screen.getByTestId('found')).toHaveTextContent('Shock');

    await wait(31);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('asks nothing while offline, and at once when the connection is back', async () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    explain.mockResolvedValue('search.error');
    const onRetry = show('shock');
    expect(screen.getByText(i18n.t('search.fallbackOffline'))).toBeInTheDocument();
    await wait(40);
    expect(explain).not.toHaveBeenCalled();

    onLine.mockReturnValue(true);
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

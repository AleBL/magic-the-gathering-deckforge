import { useState, useEffect, useRef, useCallback } from 'react';
import { buildFilterTerms, hasActiveFilters } from '../utils/searchQuery';
import { SearchFilters } from '../types';
import { EMPTY_SEARCH_FILTERS } from '../constants';
import { useCardSearchPaging } from './search/useCardSearchPaging';

/**
 * What an empty box with no filter shows: the cards most played in Commander, in that order,
 * whatever the sort says. It used to be every coloured card from A to Z, a first page of
 * "Aarakocra" and "Abandon Hope" that told nobody anything.
 */
/** An empty search browses the most played cards of a format: Commander, or the deck's own. */
const browseQuery = (format: string) => `f:${format} order:edhrec`;
const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 500;

/**
 * Result order, sent as Scryfall's own `order:` keyword so paging stays server side.
 * `name` is Scryfall's default and adds no term.
 */
export const SEARCH_SORT_ORDERS = ['name', 'cmc', 'released', 'rarity', 'usd', 'edhrec'] as const;
export type SearchSortOrder = (typeof SEARCH_SORT_ORDERS)[number];

export function useCardSearch(language: string, browseFormat = 'commander') {
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_SEARCH_FILTERS);
  const [sortOrder, setSortOrder] = useState<SearchSortOrder>('name');
  const { cards, isLoadingInitial, isLoadingMore, error, hasMore, loadFirstPage, loadNextPage, cancelActiveSearches } =
    useCardSearchPaging(language);

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialMount = useRef(true);
  const lastSearchedQueryRef = useRef(searchQuery);
  const lastSearchedFiltersRef = useRef(filters);
  const lastSearchedSortRef = useRef(sortOrder);

  const composeQuery = useCallback(
    (raw: string, order: SearchSortOrder) => {
      const terms = buildFilterTerms(filters);
      const trimmed = raw.trim();

      // An empty box with no filters would search for nothing at all; with filters, the
      // filters *are* the search.
      if (!trimmed && terms.length === 0) return browseQuery(browseFormat);

      const orderTerm = order === 'name' ? '' : `order:${order}`;
      return [trimmed, ...terms, orderTerm].filter(Boolean).join(' ');
    },
    [filters, browseFormat]
  );

  const buildQuery = useCallback((raw: string) => composeQuery(raw, sortOrder), [composeQuery, sortOrder]);

  /** Searches now, and records what was searched so the debounce below does not repeat it. */
  const startSearch = useCallback(
    async (query: string) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      lastSearchedQueryRef.current = searchQuery;
      lastSearchedFiltersRef.current = filters;
      lastSearchedSortRef.current = sortOrder;

      await loadFirstPage(query);
    },
    [loadFirstPage, searchQuery, filters, sortOrder]
  );

  useEffect(() => {
    startSearch(buildQuery(''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const raw = searchQuery.trim();
    const queryChanged = searchQuery !== lastSearchedQueryRef.current;
    const filtersChanged = JSON.stringify(filters) !== JSON.stringify(lastSearchedFiltersRef.current);
    const sortChanged = sortOrder !== lastSearchedSortRef.current;

    if (isInitialMount.current) {
      isInitialMount.current = false;
      return undefined;
    }

    if (!queryChanged && !filtersChanged && !sortChanged) {
      return undefined;
    }

    // A single letter matches most of Scryfall; waiting for the second keeps the first
    // keystroke of every search from costing a full result page.
    if (raw.length > 0 && raw.length < MIN_QUERY_LENGTH) return undefined;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      startSearch(buildQuery(searchQuery));
    }, DEBOUNCE_MS);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchQuery, filters, sortOrder, startSearch, buildQuery]);

  useEffect(() => cancelActiveSearches, [cancelActiveSearches]);

  /**
   * Fills the box (and the order, when given) and searches at once, for a starting point picked
   * from a list: the typing debounce is for keystrokes, not for a click.
   */
  const runPreset = useCallback(
    async (query: string, order?: SearchSortOrder) => {
      const nextOrder = order ?? sortOrder;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      setSearchQuery(query);
      setSortOrder(nextOrder);
      lastSearchedQueryRef.current = query;
      lastSearchedFiltersRef.current = filters;
      lastSearchedSortRef.current = nextOrder;
      await loadFirstPage(composeQuery(query, nextOrder));
    },
    [composeQuery, filters, loadFirstPage, sortOrder]
  );

  return {
    searchQuery,
    setSearchQuery,
    cards,
    isLoadingInitial,
    isLoadingMore,
    error,
    filters,
    setFilters,
    sortOrder,
    setSortOrder,
    hasMore,
    loadFirstPage: startSearch,
    loadNextPage,
    buildQuery,
    runPreset,
    /** Nothing typed and no filter: the results are the browse list, not a search. */
    isBrowsing: !searchQuery.trim() && !hasActiveFilters(filters)
  };
}

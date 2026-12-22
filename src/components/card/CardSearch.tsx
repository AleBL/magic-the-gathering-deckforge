import { useCallback, useState, useEffect, useMemo, useRef } from 'react';
import { SearchSuggestInput } from './SearchSuggestInput';
import { rememberSearch } from '../../utils/recentSearches';
import { useTranslation } from 'react-i18next';
import { LuFilter, LuSearch } from 'react-icons/lu';
import CardGrid, { CardHoverHandler } from './CardGrid';
import { CardHoverZoom } from './CardHoverZoom';
import { SearchStartShelf } from './SearchStartShelf';
import { SearchSyntaxHelp } from './SearchSyntaxHelp';
import { useEnglishPrices } from '../../hooks/search/useEnglishPrices';
import CardSizeSelector from './CardSizeSelector';
import CollectionFilterSelector from './CollectionFilterSelector';
import SearchFilters from './SearchFilters';
import CardFilterBar from './CardFilterBar';
import { ActiveFilterChips } from './ActiveFilterChips';
import CardSkeleton from './CardSkeleton';
import { Card } from '../../types/Card';
import { CardSize } from '../../types';
import { DeckFormat } from '../../types/Deck';
import { SEARCH_SORT_ORDERS, SearchSortOrder, useCardSearch } from '../../hooks/useCardSearch';
import { dispatchPendingAction, usePendingAction } from '../../hooks/usePendingAction';
import { useCollectionOwnership, OwnershipFilter } from '../../hooks/useCollectionOwnership';
import ErrorState from '../ui/ErrorState';
import EmptyState from '../ui/EmptyState';
import { APP_EVENTS, emitAppEvent, onAppEvent } from '../../constants/appEvents';
import useOnlineStatus from '../../hooks/useOnlineStatus';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useDeckStore } from '../../store/useDeckStore';
import { DeckFormatType } from '../../types/enums';
import { formatLabelKey } from '../../utils/formatLabel';

/**
 * A failed search. Offline, in an offline-first app, it says so and points to what works without
 * the network, the collection and the decks, instead of a bare "Error" with a retry.
 */
function SearchErrorNote({ error, onRetry }: { error: string; onRetry: () => void }) {
  const { t } = useTranslation();
  const isOnline = useOnlineStatus();
  if (isOnline) return <ErrorState title={t('common.errorTitle')} message={error} onRetry={onRetry} />;
  return (
    <ErrorState
      title={t('search.offlineTitle')}
      message={error}
      note={t('search.offlineMessage')}
      onRetry={onRetry}
      actions={[
        { label: t('search.offlineCollection'), onClick: () => emitAppEvent(APP_EVENTS.navigateTab, 'collection') },
        { label: t('search.offlineDecks'), onClick: () => emitAppEvent(APP_EVENTS.navigateTab, 'deck') }
      ]}
    />
  );
}

interface CardSearchProps {
  onAddToDeck?: (card: Card) => void;
  onAddTokenToDeck?: (token: Card) => void;
  activeFormat?: DeckFormat;
  /** Makes results draggable into the deck editor's drop zone (two-pane mode). */
  enableAddDrag?: boolean;
  /** Initial card size — the editor embeds this in a narrow pane, so it opts
   *  into a denser default. */
  defaultCardSize?: CardSize;
}

function CardSearch({
  onAddToDeck,
  onAddTokenToDeck,
  activeFormat,
  enableAddDrag = false,
  defaultCardSize = 'medium'
}: CardSearchProps) {
  const { i18n, t } = useTranslation();
  // The open filters take a column of their own, which the editor gives to the deck.
  const filtersOpen = useMediaQuery('(min-width: 1280px)') && !enableAddDrag;

  // While a deck is open, results add to it: each card says how many copies it holds, and the
  // collection shows read-only (a "– N +" beside "Add" read as the deck quantity). With no deck
  // open the first add starts one, and ownership can be edited here.
  const openDeckId = useDeckStore((state) => state.editingDeck.deckId);
  const openDeckName = useDeckStore((state) => state.editingDeck.deckName);
  const openDeckCards = useDeckStore((state) => state.currentDeck);
  const inDeckCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of openDeckCards) counts.set(card.name, (counts.get(card.name) ?? 0) + 1);
    return counts;
  }, [openDeckCards]);
  const addTargetName = openDeckId ? openDeckName || t('deck.unnamedDeck') : null;
  // While a deck with a format is edited, the empty search browses that format's staples: a
  // Modern deck used to start on "Popular in Commander".
  const openDeckFormat = useDeckStore((state) => state.editingDeck.deckFormat);
  const browseFormat =
    openDeckId && openDeckFormat && openDeckFormat !== DeckFormatType.FREEFORM ? openDeckFormat : 'commander';
  const [cardSize, setCardSize] = useState<CardSize>(defaultCardSize);

  const {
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
    loadFirstPage,
    loadNextPage,
    buildQuery,
    runPreset,
    isBrowsing
  } = useCardSearch(i18n.language || 'en', browseFormat);

  const [ownership, setOwnership] = useState<OwnershipFilter>('all');

  // A search asked for from another tab: the collection's "see the missing ones" for a set.
  const pendingSearch = useDeckStore((state) => state.pendingSearch);
  const setPendingSearch = useDeckStore((state) => state.setPendingSearch);
  useEffect(() => {
    if (!pendingSearch) return;
    setPendingSearch(null);
    if (pendingSearch.missingOnly) setOwnership('missing');
    void runPreset(pendingSearch.query, 'name');
  }, [pendingSearch, setPendingSearch, runPreset]);
  const { apply: applyOwnership } = useCollectionOwnership();

  // Page-local: Scryfall has no "cards I own" query, so a page can filter down to nothing.
  const visibleCards = applyOwnership(cards, ownership);
  // Off the raw results, which keep their identity between renders: the filtered list is new
  // on every render and would ask again each time.
  const englishPrices = useEnglishPrices(cards);

  // The large preview of the card the mouse rests on. Not at XL, where the card is that size.
  const hoverZoomRef = useRef<CardHoverHandler | null>(null);
  const handleCardHover = useCallback<CardHoverHandler>((hover) => hoverZoomRef.current?.(hover), []);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  usePendingAction({
    'focus-search': () => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    }
  });

  // A card search asked for from the command palette, which switched to this tab first.
  const pendingSearchQuery = useDeckStore((state) => state.pendingSearchQuery);
  const setPendingSearchQuery = useDeckStore((state) => state.setPendingSearchQuery);
  useEffect(() => {
    if (pendingSearchQuery === null) return;
    setPendingSearchQuery(null);
    setSearchQuery(pendingSearchQuery);
  }, [pendingSearchQuery, setPendingSearchQuery, setSearchQuery]);

  useEffect(() => {
    return onAppEvent(APP_EVENTS.escape, () => searchInputRef.current?.blur());
  }, []);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadNextPage();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [loadNextPage]);

  const ownershipFilter = (
    <div>
      <h3 className="rule-heading font-display mb-3">{t('search.ownership')}</h3>
      <CollectionFilterSelector value={ownership} onChange={setOwnership} />
    </div>
  );

  // Browsing (an empty search) has a fixed order and its own heading over the results, so a count
  // and a sort for it would describe nothing, and the card size sits on that heading's line.
  const resultLine = isBrowsing ? null : (
    <div className="search-result-line">
      {!isLoadingInitial && !error && cards.length > 0 ? (
        <span className="font-book italic text-base text-fg-secondary" aria-live="polite">
          {hasMore
            ? t('search.resultCountMore', { count: visibleCards.length })
            : t('search.resultCount', { count: visibleCards.length })}
        </span>
      ) : null}
      <div className="ml-auto flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-fg-secondary">
          <span className="whitespace-nowrap">{t('search.sortBy')}</span>
          <select
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value as SearchSortOrder)}
            className="h-9 px-2.5 rounded-lg bg-surface-1 border border-line-strong text-sm text-fg cursor-pointer"
          >
            {SEARCH_SORT_ORDERS.map((order) => (
              <option key={order} value={order}>
                {t(`search.sortOrders.${order}`)}
              </option>
            ))}
          </select>
        </label>
        <CardSizeSelector selectedSize={cardSize} onSizeChange={setCardSize} />
      </div>
    </div>
  );

  return (
    <div className={filtersOpen ? 'search-spread' : 'h-full'}>
      {filtersOpen ? (
        <aside className="search-spread-tools custom-scrollbar" aria-label={t('search.advancedFilters')}>
          <div>
            <h3 className="rule-heading font-display mb-1">{t('search.groupColors')}</h3>
            <CardFilterBar filters={filters} setFilters={setFilters} mobileLayout />
          </div>
          <SearchFilters inline filters={filters} setFilters={setFilters} extraFilters={ownershipFilter} />
        </aside>
      ) : null}

      <div className="flex flex-col h-full min-w-0 bg-surface-0">
        <div className="bg-surface-0 border-b border-line sticky top-0 z-10 px-4 sm:px-6 py-3">
          {/* `@container`: the advanced filters panel opens in two columns where this row is
              wide enough for them, which the editor's search pane is not. */}
          <div className="@container flex w-full flex-col gap-2.5">
            {/* Main Search Input */}
            <div className="flex flex-row gap-2 sm:gap-3">
              <SearchSuggestInput
                value={searchQuery}
                onChange={setSearchQuery}
                onSubmit={(text) => loadFirstPage(buildQuery(text))}
                inputRef={searchInputRef}
              />
              <SearchSyntaxHelp
                onPick={(query) => {
                  setSearchQuery(query);
                  searchInputRef.current?.focus();
                }}
              />
              <button
                onClick={() => {
                  rememberSearch(searchQuery);
                  loadFirstPage(buildQuery(searchQuery));
                }}
                className="px-5 sm:px-8 py-2.5 bg-primary hover:bg-primary-hover text-on-primary rounded-xl font-medium transition-colors duration-150 active:scale-[0.98] whitespace-nowrap"
              >
                {t('search.searchButton')}
              </button>
              {/* Below sm the filter row is hidden; this opens the same filters
                  sheet — needed inside the deck editor, where the navbar shows the
                  page menu instead of the search filter button. */}
              <button
                type="button"
                onClick={() => dispatchPendingAction('open-search-filters')}
                className="sm:hidden shrink-0 w-14 flex items-center justify-center rounded-2xl bg-surface-2 border border-line text-fg-secondary active:scale-95 transition"
                aria-label={t('search.advancedFilters')}
                title={t('search.advancedFilters')}
              >
                <LuFilter />
              </button>
            </div>

            {filtersOpen ? (
              resultLine
            ) : (
              // Hidden below `sm`, where these controls live in the filters sheet instead (see
              // mobileExtras). SearchFilters stays mounted so its pendingAction listener keeps
              // working; its BottomSheet portals to <body>, escaping this hidden row.
              <div className="hidden sm:flex flex-wrap items-center gap-3">
                <SearchFilters
                  filters={filters}
                  setFilters={setFilters}
                  extraFilters={ownershipFilter}
                  mobileExtras={
                    <div className="space-y-3">
                      <CardFilterBar filters={filters} setFilters={setFilters} mobileLayout />
                      <div className="pt-2 border-t border-line">
                        <span className="form-label">{t('search.cardSize')}</span>
                        <CardSizeSelector selectedSize={cardSize} onSizeChange={setCardSize} />
                      </div>
                    </div>
                  }
                />
                {/* Its own container, narrow on purpose: the types stay folded in their menu. */}
                <div className="@container w-[23rem]">
                  <CardFilterBar filters={filters} setFilters={setFilters} />
                </div>
                {resultLine}
              </div>
            )}

            {/* What the advanced panel is filtering by, at every width: on a phone the panel lives
                in a sheet, so this is the only place the active filters show. */}
            <ActiveFilterChips
              filters={filters}
              setFilters={setFilters}
              ownership={ownership}
              onOwnershipChange={setOwnership}
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-surface-0 p-4 sm:p-6">
          <div className="w-full">
            {isLoadingInitial && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-4">
                {Array.from({ length: 21 }).map((_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            )}

            {!isLoadingInitial && error && (
              <SearchErrorNote error={error} onRetry={() => loadFirstPage(buildQuery(searchQuery))} />
            )}

            {!isLoadingInitial && !error && visibleCards.length === 0 && (
              <EmptyState
                icon={<LuSearch />}
                title={t('search.noResults')}
                description={t('search.tryAdjustingFilters')}
                suggestions={[
                  {
                    label: 't:dragon',
                    onClick: () => {
                      setSearchQuery('t:dragon');
                      loadFirstPage(buildQuery('t:dragon'));
                      searchInputRef.current?.focus();
                    }
                  },
                  {
                    label: 'c:red cmc=3',
                    onClick: () => {
                      setSearchQuery('c:red cmc=3');
                      loadFirstPage(buildQuery('c:red cmc=3'));
                      searchInputRef.current?.focus();
                    }
                  },
                  {
                    label: 'o:"draw a card"',
                    onClick: () => {
                      setSearchQuery('o:"draw a card"');
                      loadFirstPage(buildQuery('o:"draw a card"'));
                      searchInputRef.current?.focus();
                    }
                  }
                ]}
              />
            )}

            {isBrowsing && !error ? (
              <>
                <SearchStartShelf onSearch={(query, order) => void runPreset(query, order)} />
                <div className="mb-3 flex items-center gap-4">
                  <h2 className="deck-group-heading min-w-0 flex-1">
                    <span className="section-label">
                      {browseFormat === 'commander'
                        ? t('search.browseTitle')
                        : t('search.browseTitleFormat', { format: t(formatLabelKey(browseFormat)) })}
                    </span>
                  </h2>
                  {/* A phone has it in the filters sheet. */}
                  <div className="max-sm:hidden">
                    <CardSizeSelector selectedSize={cardSize} onSizeChange={setCardSize} />
                  </div>
                </div>
              </>
            ) : null}

            {!isLoadingInitial && !error && visibleCards.length > 0 && (
              <div className="animate-in fade-in duration-500">
                <CardGrid
                  cards={visibleCards}
                  size={cardSize}
                  onAddToDeck={onAddToDeck}
                  onAddTokenToDeck={onAddTokenToDeck}
                  activeFormat={activeFormat}
                  // Offered at every size: at S/M the overlay fades in on hover instead of
                  // covering the art, which is why it used to be withheld there entirely.
                  showCollectionControls
                  collectionReadOnly={Boolean(openDeckId)}
                  showAddBar={Boolean(onAddToDeck)}
                  inDeckCounts={inDeckCounts}
                  addTargetName={addTargetName}
                  isAddDraggable={enableAddDrag}
                  showPrintCaption
                  englishPrices={englishPrices}
                  onCardHover={cardSize === 'xlarge' ? undefined : handleCardHover}
                />
                <CardHoverZoom handlerRef={hoverZoomRef} />
              </div>
            )}

            {!isLoadingInitial && hasMore && (
              <div ref={sentinelRef} className="mt-8 mb-12">
                {/* Skeletons would promise results the filter may discard. */}
                {isLoadingMore && ownership !== 'all' ? (
                  <p className="text-center text-xs font-semibold text-fg-muted">{t('search.loadingMoreFiltered')}</p>
                ) : null}
                {isLoadingMore && ownership === 'all' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-4 opacity-50">
                    {Array.from({ length: 7 }).map((_, i) => (
                      <CardSkeleton key={i} />
                    ))}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CardSearch;

import { RefObject, useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Engraving } from '../icons';
import CardGrid, { CardHoverHandler } from './CardGrid';
import { CardHoverZoom } from './CardHoverZoom';
import CardSizeSelector from './CardSizeSelector';
import { CardSkeletonGrid } from './CardSkeleton';
import { SearchFallback } from './SearchFallback';
import { SearchStartShelf } from './SearchStartShelf';
import { EMPTY_SEARCH_FILTERS } from '../../constants';
import { useEnglishPrices } from '../../hooks/search/useEnglishPrices';
import { useCardSearch } from '../../hooks/useCardSearch';
import { useDeckStore } from '../../store/useDeckStore';
import { CardSize } from '../../types';
import { Card } from '../../types/Card';
import { DeckFormat } from '../../types/Deck';
import { matchesFilters } from '../../utils/collectionFilter';
import { formatLabelKey } from '../../utils/formatLabel';
import { countAllFilters } from '../../utils/searchQuery';
import EmptyState from '../ui/EmptyState';

interface SearchResultsProps {
  readonly search: ReturnType<typeof useCardSearch>;
  /** The results left by the ownership filter, and that filter for cards from anywhere else. */
  readonly visibleCards: Card[];
  readonly narrowByOwnership: (cards: Card[]) => Card[];
  readonly isNarrowed: boolean;
  /** The format whose staples an empty search shows. */
  readonly browseFormat: string;
  readonly cardSize: CardSize;
  readonly onCardSizeChange: (size: CardSize) => void;
  readonly searchInputRef: RefObject<HTMLInputElement | null>;
  readonly onAddToDeck?: (card: Card) => void;
  readonly onAddTokenToDeck?: (token: Card) => void;
  readonly activeFormat?: DeckFormat;
  readonly enableAddDrag: boolean;
}

/** Asks for the next page as the end of the results comes into view. */
function NextPageSentinel({ onReach, children }: { onReach: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && onReach(), { threshold: 0.1 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [onReach]);
  return (
    <div ref={ref} className="mt-8 mb-12">
      {children}
    </div>
  );
}

/** What a search found, or the browse shelf before one, or why there is nothing. */
export function SearchResults({
  search,
  visibleCards,
  narrowByOwnership,
  isNarrowed,
  browseFormat,
  cardSize,
  onCardSizeChange,
  searchInputRef,
  onAddToDeck,
  onAddTokenToDeck,
  activeFormat,
  enableAddDrag
}: SearchResultsProps) {
  const { t } = useTranslation();
  const { searchQuery, setSearchQuery, filters, setFilters, error, loadFirstPage, buildQuery } = search;

  // Results add to the open deck, and each card says how many copies it holds; with no deck open
  // the first add starts one. The collection shows read-only: two quantities on a card read as one.
  const openDeckId = useDeckStore((state) => state.editingDeck.deckId);
  const openDeckName = useDeckStore((state) => state.editingDeck.deckName);
  const openDeckCards = useDeckStore((state) => state.currentDeck);
  const inDeckCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of openDeckCards) counts.set(card.name, (counts.get(card.name) ?? 0) + 1);
    return counts;
  }, [openDeckCards]);

  // Only Scryfall knows its oracle tags: with one set, no local card can be said to match.
  const narrowLocally = useCallback(
    (local: Card[]) =>
      filters.oracleTag ? [] : narrowByOwnership(local.filter((card) => matchesFilters(card, filters))),
    [narrowByOwnership, filters]
  );
  // Off the raw results, which keep their identity between renders: the filtered list is new
  // on every render and would ask again each time.
  const englishPrices = useEnglishPrices(search.cards);

  // The large preview of the card the mouse rests on. Not at XL, where the card is that size.
  const hoverZoomRef = useRef<CardHoverHandler | null>(null);
  const handleCardHover = useCallback<CardHoverHandler>((hover) => hoverZoomRef.current?.(hover), []);

  const renderGrid = (shown: Card[]) => (
    <CardGrid
      cards={shown}
      size={cardSize}
      onAddToDeck={onAddToDeck}
      onAddTokenToDeck={onAddTokenToDeck}
      activeFormat={activeFormat}
      showCollectionControls
      collectionReadOnly
      showAddBar={Boolean(onAddToDeck)}
      inDeckCounts={inDeckCounts}
      addTargetName={openDeckId ? openDeckName || t('deck.unnamedDeck') : null}
      isAddDraggable={enableAddDrag}
      showPrintCaption
      englishPrices={englishPrices}
      onCardHover={cardSize === 'xlarge' ? undefined : handleCardHover}
    />
  );

  const isSettled = !search.isLoadingInitial;

  return (
    <>
      {isSettled ? null : <CardSkeletonGrid count={21} />}

      {isSettled && !error && visibleCards.length === 0 && (
        <EmptyState
          icon={<Engraving name="search" />}
          title={searchQuery.trim() ? t('search.noResultsFor', { query: searchQuery.trim() }) : t('search.noResults')}
          description={t('search.tryAdjustingFilters')}
          action={
            countAllFilters(filters) > 0
              ? { label: t('search.withoutFilters'), onClick: () => setFilters(EMPTY_SEARCH_FILTERS) }
              : undefined
          }
          suggestions={[
            [t('search.tryDragons'), 't:dragon'],
            [t('search.tryRedThree'), 'c:red cmc=3'],
            [t('search.tryDraw'), 'o:"draw a card"']
          ].map(([label, query]) => ({
            label,
            onClick: () => {
              setSearchQuery(query);
              loadFirstPage(buildQuery(query));
              searchInputRef.current?.focus();
            }
          }))}
        />
      )}

      {search.isBrowsing ? (
        <>
          <SearchStartShelf onSearch={(query, order) => void search.runPreset(query, order)} />
          <div className={`mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 ${error ? 'hidden' : ''}`}>
            <h2 className="deck-group-heading min-w-0 flex-[1_1_14rem]">
              <span className="section-label">
                {browseFormat === 'commander'
                  ? t('search.browseTitle')
                  : t('search.browseTitleFormat', { format: t(formatLabelKey(browseFormat)) })}
              </span>
            </h2>
            {/* A phone has it in the filters sheet. */}
            <div className="ml-auto max-sm:hidden">
              <CardSizeSelector hasLabel selectedSize={cardSize} onSizeChange={onCardSizeChange} />
            </div>
          </div>
        </>
      ) : null}

      {isSettled && error ? (
        <SearchFallback
          query={searchQuery}
          scryfallQuery={buildQuery(searchQuery)}
          narrow={narrowLocally}
          onRetry={() => loadFirstPage(buildQuery(searchQuery))}
        >
          {renderGrid}
        </SearchFallback>
      ) : null}

      {isSettled && !error && visibleCards.length > 0 && (
        <div className="animate-in fade-in duration-500">
          {renderGrid(visibleCards)}
          <CardHoverZoom handlerRef={hoverZoomRef} />
        </div>
      )}

      {isSettled && search.hasMore && (
        <NextPageSentinel onReach={search.loadNextPage}>
          {/* Skeletons would promise results the filter may discard. */}
          {search.isLoadingMore && isNarrowed ? (
            <p className="text-center text-xs font-semibold text-fg-muted">{t('search.loadingMoreFiltered')}</p>
          ) : null}
          {search.isLoadingMore && !isNarrowed ? <CardSkeletonGrid count={7} className="opacity-50" /> : null}
        </NextPageSentinel>
      )}
    </>
  );
}

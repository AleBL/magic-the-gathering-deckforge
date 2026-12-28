import { useCallback, useMemo, useRef, useState, ChangeEvent } from 'react';
import { useDeckUses } from '../../hooks/useDeckUses';
import CollectionQuickAdd from './CollectionQuickAdd';
import { useTranslation } from 'react-i18next';
import { LuChevronUp, LuEllipsis, LuPlus, LuX } from 'react-icons/lu';
import { Engraving, ExportIcon, ImportIcon, RibbonIcon, SearchIcon, ShelfIcon, TrashIcon, WaitingIcon } from '../icons';
import { SearchFilters } from '../../types';
import { EMPTY_SEARCH_FILTERS } from '../../constants';
import { useCardSizePreference } from '../../hooks/useCardSizePreference';
import { useCollection, CollectionView } from '../../hooks/useCollection';
import { useCollectionImportExport } from '../../hooks/useCollectionImportExport';
import { useCollectionSettings } from '../../store/useCollectionSettings';
import { localizedCardName } from '../../utils/cardFaces';
import { matchesFilters } from '../../utils/collectionFilter';
import { clearCollection } from '../../services/collectionService';
import { MenuButton } from '../ui/MenuButton';
import CardFilterBar from '../card/CardFilterBar';
import CardSizeSelector from '../card/CardSizeSelector';
import SearchFiltersPanel from '../card/SearchFilters';
import CardDetailModal from '../card/CardDetailModal';
import { CollectionListView } from './CollectionListView';
import { CollectionChecklistView } from './CollectionChecklistView';
import { CollectionBySetView } from './CollectionBySetView';
import { CollectionBinderView } from './CollectionBinderView';
import { CollectionViewOptions, type CollectionViewMode } from './CollectionViewOptions';
import type { BinderLayout } from './CollectionBinderView';
import { STORAGE_KEYS } from '../../constants/storage';
/** The collection has one mode the deck tab does not: a tick-list for stocktaking. */
import type { Card } from '../../types/Card';
import VirtualizedCardGrid from '../card/VirtualizedCardGrid';
import EmptyState from '../ui/EmptyState';
import CardSkeleton from '../card/CardSkeleton';
import CustomDialog from '../ui/CustomDialog';
import BottomSheet from '../ui/BottomSheet';
import useDialog from '../../hooks/useDialog';
import { useSlidingMark } from '../../hooks/useSlidingMark';
import { CollectionSummaryBar, CurrencyChoice } from './CollectionSummaryBar';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import { usePendingAction } from '../../hooks/usePendingAction';
import { CollectionHighlights } from './CollectionHighlights';

/** Not over the binder, whose leaves are sized to fit the window whole. */
const showsHighlights = (view: CollectionView, viewMode: CollectionViewMode, worth: number) =>
  view === 'owned' && viewMode !== 'binder' && worth > 0;

function CollectionManager() {
  const { t } = useTranslation();
  const [view, setView] = useState<CollectionView>('owned');
  // The search's starting points open the collection on the owned cards or on the wishlist.
  usePendingAction({
    'show-collection-owned': () => setView('owned'),
    'show-collection-wishlist': () => setView('wishlist')
  });
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_SEARCH_FILTERS);
  const [setFilter, setSetFilter] = useState('');
  const [nameQuery, setNameQuery] = useState('');
  // The quick add opens in a sheet: inline, with its hint and examples, it and the totals took
  // about half of a 900px window before the first card.
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [cardSize, setCardSize] = useCardSizePreference();
  const [viewMode, setViewMode] = useState<CollectionViewMode>('grid');
  const [binderLayout, setBinderLayout] = useState<BinderLayout>('3x3');
  /**
   * Below lg, whether the filters and the totals show: stacked there, they take a good third of
   * the height. The choice is remembered, not asked for once per visit.
   */
  const [areToolsOpen, setAreToolsOpen] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.collectionToolsOpen);
      if (stored !== null) return stored !== 'false';
      // First visit on a phone: the summary, quick add and filters filled the first screen and
      // no card showed above the fold. They start folded there; one tap opens them.
      return !window.matchMedia('(max-width: 639px)').matches;
    } catch {
      return true;
    }
  });

  const toggleTools = () => {
    setAreToolsOpen((open) => {
      const next = !open;
      try {
        localStorage.setItem(STORAGE_KEYS.collectionToolsOpen, String(next));
      } catch {
        // Ignore persistence failures (private mode); the session still honours the choice.
      }
      return next;
    });
  };
  // The grid's CardItem owns its own modal; the list and stack views do not, so the tab holds
  // the selection for them.
  const [detailCard, setDetailCard] = useState<Card | null>(null);

  const { entries, visibleEntries, summary, isLoading } = useCollection(view, filters);
  // Nothing owned yet: totals, filters and views of nothing only stood before the way to start.
  const isFirstVisit = view === 'owned' && !isLoading && summary.uniquePrintings === 0;
  const currency = useCollectionSettings((state) => state.currency);
  const setCurrency = useCollectionSettings((state) => state.setCurrency);
  const { isImporting, importProgress, exportCsv, importCsv } = useCollectionImportExport(entries);
  const { dialogState, showConfirm, closeDialog } = useDialog();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Sets present in the current view, for the set dropdown.
  const availableSets = useMemo(() => {
    const seen = new Map<string, string>();
    for (const entry of entries) {
      if (entry.set) seen.set(entry.set, entry.card.set_name || entry.set.toUpperCase());
    }
    return Array.from(seen, ([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [entries]);

  const matchesCard = useCallback(
    (card: Card) => {
      // The search tab turns these filters into a Scryfall query; here the cards are already in
      // hand, so the same predicates are applied locally and the tab keeps working offline.
      if (!matchesFilters(card, filters)) return false;
      // Printed name too, so a localised collection is searched by what is on the card.
      const term = nameQuery.trim().toLowerCase();
      return [card.name, localizedCardName(card)].some((name) => name.toLowerCase().includes(term));
    },
    [filters, nameQuery]
  );

  const displayedEntries = useMemo(
    () => visibleEntries.filter((entry) => (!setFilter || entry.set === setFilter) && matchesCard(entry.card)),
    [visibleEntries, setFilter, matchesCard]
  );

  const usesOf = useDeckUses();
  const wantedFor = useCallback(
    (card: Card) => {
      const names = usesOf(card).map(({ deck }) => deck.name);
      return names.length > 0 ? t('collection.wantedFor', { decks: names.join(', ') }) : t('collection.wantedNoDeck');
    },
    [usesOf, t]
  );

  const tabs = useSlidingMark('[aria-pressed="true"]', view);
  const cards = useMemo(() => displayedEntries.map((entry) => entry.card), [displayedEntries]);
  const englishPrices = useMemo(
    () => new Map(displayedEntries.map((entry) => [entry.id, entry.fallbackPrices ?? null] as const)),
    [displayedEntries]
  );

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) await importCsv(file);
    event.target.value = '';
  };

  const handleClear = () => {
    showConfirm(
      t('collection.clearTitle'),
      t('collection.clearConfirm'),
      () => clearCollection(),
      'danger',
      // Copies, the number the collection shows, not printings: two Bolts of one printing said
      // "Delete 1 card". A wishlisted card with no copies still counts once.
      t('collection.clearConfirmAction', {
        count: entries.reduce((total, entry) => total + Math.max(entry.quantity, 1), 0)
      })
    );
  };

  // The two views are dividers standing on the header's rule, like the deck's zones, the count
  // in gilt on the open one.
  const viewTab = (value: CollectionView, icon: React.ReactNode, label: string, count: number) => (
    <button
      type="button"
      onClick={() => setView(value)}
      aria-pressed={view === value}
      className={`zone-divider collection-view-tab ${view === value ? 'zone-divider-active' : ''}`}
    >
      {icon}
      {label}
      <span className="zone-divider-count">{count}</span>
    </button>
  );

  const hasHighlights = showsHighlights(view, viewMode, summary.totalValue);
  const totals = (
    <CollectionSummaryBar
      summary={summary}
      currency={currency}
      onCurrencyChange={setCurrency}
      view={view}
      isInHighlights={hasHighlights}
    />
  );

  return (
    <div className="workspace-container">
      <div ref={scrollRef} className="workspace-body">
        <div className="flex flex-col gap-4 p-4">
          {/* One row from lg. md: the title and the actions, the tabs under them across the width
              (at 820 one row ran past the edge, "Ocultar filtros" off screen). Phones: stacked. */}
          <div className="panel-header panel-header-tabs relative z-10 flex-col items-start gap-3 md:flex-row md:flex-wrap md:items-center lg:flex-nowrap lg:items-end">
            <h2 className="text-fg text-xl font-display flex items-center gap-2 shrink-0 max-md:min-h-11 lg:pb-2.5">
              <ShelfIcon className="text-accent shrink-0" />
              {t('collection.title')}
            </h2>
            {view === 'owned' && !isFirstVisit ? (
              <button
                type="button"
                className="primary-button absolute right-0 top-0 px-3 text-sm md:hidden"
                onClick={() => setIsQuickAddOpen(true)}
              >
                <LuPlus aria-hidden="true" />
                {t('collection.addShort')}
              </button>
            ) : null}

            {/* Beside the title from lg, so a tab stays where it was clicked: centred, both moved
                when "Add cards" left the row with the wishlist. Last below lg, on the rule. */}
            <div
              ref={tabs.rootRef}
              className="sliding-tabs order-last lg:order-none flex w-full lg:w-auto lg:flex-1 lg:pl-6 items-end gap-1"
            >
              {tabs.mark ? <span aria-hidden="true" className="zone-divider-mark" style={tabs.mark} /> : null}
              {viewTab('owned', <ShelfIcon className="text-xs" />, t('collection.owned'), summary.uniquePrintings)}
              {viewTab('wishlist', <RibbonIcon className="text-xs" />, t('collection.wishlist'), summary.wishlistCount)}
            </div>

            {/* Below lg: three equal compact buttons filling the row. The view picker lives
                here rather than in the filter panel, so collapsing the panel cannot strand
                someone inside the binder with no way back to the grid. */}
            <div
              className={
                isFirstVisit
                  ? 'hidden'
                  : `grid grid-cols-[1fr_auto_1fr] gap-2 w-full md:flex md:w-auto md:ml-auto md:items-center lg:ml-0 lg:pb-2 ${isLoading ? 'invisible' : ''}`
              }
            >
              {view === 'owned' ? (
                <button
                  type="button"
                  className="primary-button px-3 text-sm whitespace-nowrap max-md:hidden"
                  onClick={() => setIsQuickAddOpen(true)}
                >
                  <LuPlus aria-hidden="true" />
                  {t('collection.addCards')}
                </button>
              ) : null}
              {/* Import, export and clearing share one menu: the destructive one is out of the
                  toolbar (DESIGN.md) and still asks, naming how much it deletes. */}
              <MenuButton
                label={t('collection.moreActions')}
                icon={<LuEllipsis className="text-xs shrink-0" aria-hidden="true" />}
                buttonClassName="w-full flex items-center justify-center gap-2 px-2 md:px-3 py-2 rounded-xl text-xs md:text-sm font-semibold bg-surface-1 text-fg-secondary border border-line hover:bg-surface-2 transition-colors"
                labelClassName="truncate"
                items={[
                  {
                    key: 'import',
                    label: isImporting ? t('collection.importing') : t('collection.importCsv'),
                    icon: <ImportIcon className="shrink-0" aria-hidden="true" />,
                    onSelect: () => fileInputRef.current?.click(),
                    disabled: isImporting
                  },
                  {
                    key: 'export',
                    label: t('collection.exportCsv'),
                    icon: <ExportIcon className="shrink-0" aria-hidden="true" />,
                    onSelect: exportCsv
                  },
                  {
                    key: 'clear',
                    label: t('collection.clearTitle'),
                    icon: <TrashIcon className="shrink-0" aria-hidden="true" />,
                    onSelect: handleClear,
                    disabled: entries.length === 0,
                    danger: true
                  }
                ]}
              />

              <CollectionViewOptions
                viewMode={viewMode}
                setViewMode={setViewMode}
                binderLayout={binderLayout}
                onBinderLayoutChange={setBinderLayout}
              />

              <button
                type="button"
                onClick={toggleTools}
                aria-expanded={areToolsOpen}
                aria-controls="collection-tools"
                aria-label={areToolsOpen ? t('collection.hideTools') : t('collection.showTools')}
                title={areToolsOpen ? t('collection.hideTools') : t('collection.showTools')}
                className="flex lg:hidden items-center justify-center gap-2 px-2 md:px-3 py-2 rounded-xl text-xs md:text-sm font-semibold bg-surface-1 text-fg-secondary border border-line hover:bg-surface-2 transition-colors"
              >
                <LuChevronUp
                  className={`text-xs shrink-0 transition-transform duration-200 ${areToolsOpen ? '' : 'rotate-180'}`}
                />
                {/* Named at every width: a bare chevron did not say what it opened. The full
                    "Show/Hide…" stays the accessible name and the tooltip. */}
                <span className="truncate">{t('collection.toolsLabel')}</span>
              </button>
            </div>
          </div>

          <BottomSheet
            isOpen={isQuickAddOpen}
            onClose={() => setIsQuickAddOpen(false)}
            labelledBy="collection-quick-add-title"
            className="space-y-4 sm:max-w-2xl!"
          >
            <div className="flex items-center justify-between">
              <h2 id="collection-quick-add-title" className="rule-heading font-display flex-1">
                {t('collection.addCards')}
              </h2>
              <button
                type="button"
                onClick={() => setIsQuickAddOpen(false)}
                className="text-fg-muted hover:text-fg-secondary transition-colors cursor-pointer p-2 -my-2"
                aria-label={t('common.close')}
              >
                <LuX />
              </button>
            </div>
            <CollectionQuickAdd />
          </BottomSheet>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImport}
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
          />

          {/* A real collection file is thousands of rows and the requests are deliberately
              paced, so the import takes tens of seconds. Without this the app looked frozen:
              one disabled button and no sign that anything was happening. */}
          {isImporting && (
            <div className="modal-overlay" role="status" aria-live="polite">
              <div className="bg-surface-1 border border-line rounded-2xl shadow-2xl w-full max-w-sm p-6 flex flex-col items-center gap-3 text-center">
                <WaitingIcon className="text-3xl text-accent" />
                <h3 className="text-sm font-semibold text-fg">{t('collection.importingTitle')}</h3>
                {importProgress && importProgress.total > 0 ? (
                  <>
                    <p className="text-xs font-semibold text-fg-secondary tabular-nums">
                      {t('collection.importingProgress', {
                        done: importProgress.done,
                        total: importProgress.total
                      })}
                    </p>
                    <div className="w-full h-2 rounded-full bg-surface-3 overflow-hidden">
                      <div
                        className="h-full bg-accent transition-[width] duration-300"
                        style={{
                          width: `${Math.round((importProgress.done / importProgress.total) * 100)}%`
                        }}
                      />
                    </div>
                  </>
                ) : (
                  <p className="text-xs font-semibold text-fg-secondary">{t('collection.importing')}</p>
                )}
                <p className="text-xs text-fg-muted leading-snug">{t('collection.importingHint')}</p>
              </div>
            </div>
          )}

          {hasHighlights ? (
            <CollectionHighlights entries={entries} currency={currency} onSelectCard={setDetailCard} totals={totals} />
          ) : null}

          {/* Below lg the filters fold away, to leave the screen to the cards; from lg up they are a
              single line and stay. While loading they only keep their place: a first visit has none
              of them to show. */}
          <div
            id="collection-tools"
            className={
              isFirstVisit ? 'hidden' : `${areToolsOpen ? '' : 'max-lg:hidden'} ${isLoading ? 'invisible' : ''}`
            }
          >
            {/* One row: the filters, the name, the set, the card size and, where no highlights stand
                above to hold them, the totals. The colour
                and type quick filters live in the filters panel (and in the phone's sheet), not on
                a row of their own. The filters come first so the panel opens from the left edge.
                Rarity lives in the advanced panel only: a second rarity select on this row set
                the same filter. */}
            <div className="@container flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
              <label className="relative block sm:order-2 sm:flex-1 sm:min-w-[11rem] sm:max-w-[22rem]">
                <span className="sr-only">{t('collection.searchLabel')}</span>
                <SearchIcon
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={nameQuery}
                  onChange={(event) => setNameQuery(event.target.value)}
                  placeholder={t('collection.searchPlaceholder')}
                  className="w-full pl-11 pr-4 py-2.5 bg-surface-1 border border-line-strong rounded-xl text-base text-fg placeholder:text-fg-muted focus:outline-none focus:border-fg-muted focus-visible:outline-2 focus-visible:outline-focus transition-colors duration-150"
                />
              </label>
              <div className="contents">
                <SearchFiltersPanel
                  filters={filters}
                  setFilters={setFilters}
                  hideOracleTag
                  extraFilters={
                    <div className="max-sm:hidden">
                      <h3 className="rule-heading font-display mb-3">{t('collection.colorsTypes')}</h3>
                      <CardFilterBar filters={filters} setFilters={setFilters} mobileLayout />
                    </div>
                  }
                  mobileExtras={
                    <div className="space-y-3">
                      <CardFilterBar filters={filters} setFilters={setFilters} mobileLayout />
                      {viewMode === 'grid' ? (
                        <div className="pt-2 border-t border-line">
                          <span className="form-label">{t('search.cardSize')}</span>
                          <CardSizeSelector selectedSize={cardSize} onSizeChange={setCardSize} />
                        </div>
                      ) : null}
                    </div>
                  }
                />
                <label className="sm:order-3 flex items-center justify-between sm:justify-start gap-2 text-sm font-medium text-fg-secondary">
                  {t('collection.set')}
                  <select
                    value={setFilter}
                    onChange={(e) => setSetFilter(e.target.value)}
                    className="flex-1 sm:flex-none max-w-[60%] sm:max-w-[190px] rounded-lg border border-line-strong bg-surface-1 px-2.5 py-2 text-sm font-medium text-fg"
                  >
                    <option value="">{t('search.all')}</option>
                    {availableSets.map((set) => (
                      <option key={set.code} value={set.code}>
                        {set.name}
                      </option>
                    ))}
                  </select>
                </label>
                {/* Card size only means anything where cards are drawn at a chosen size. */}
                {viewMode === 'grid' ? (
                  <div className="hidden sm:order-4 sm:block">
                    <CardSizeSelector selectedSize={cardSize} onSizeChange={setCardSize} />
                  </div>
                ) : null}
                <div className="sm:order-5 sm:ml-auto">
                  {hasHighlights ? (
                    <CurrencyChoice currency={currency} onChange={setCurrency} className="lg:hidden" />
                  ) : (
                    totals
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Skeletons while IndexedDB answers, or a full collection reads as empty. */}
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-4">
              {Array.from({ length: 14 }).map((_, index) => (
                <CardSkeleton key={index} />
              ))}
            </div>
          ) : cards.length > 0 || (viewMode === 'checklist' && setFilter) ? (
            <>
              {viewMode === 'grid' ? (
                <VirtualizedCardGrid
                  cards={cards}
                  size={cardSize}
                  scrollRef={scrollRef}
                  showCollectionControls
                  englishPrices={englishPrices}
                  noteOf={view === 'wishlist' ? wantedFor : undefined}
                />
              ) : viewMode === 'list' ? (
                <CollectionListView
                  entries={displayedEntries}
                  currency={currency}
                  onSelectCard={setDetailCard}
                  scrollRef={scrollRef}
                />
              ) : viewMode === 'checklist' ? (
                <CollectionChecklistView
                  entries={displayedEntries}
                  allEntries={entries}
                  matchesCard={matchesCard}
                  setCode={setFilter}
                  onSelectCard={setDetailCard}
                  scrollRef={scrollRef}
                />
              ) : viewMode === 'bySet' ? (
                <CollectionBySetView entries={displayedEntries} onSelectCard={setDetailCard} />
              ) : viewMode === 'binder' ? (
                <CollectionBinderView entries={displayedEntries} onSelectCard={setDetailCard} layout={binderLayout} />
              ) : null}
            </>
          ) : isFirstVisit ? (
            <EmptyState
              icon={<Engraving name="shelf" />}
              title={t('collection.firstVisitTitle')}
              description={t('collection.firstVisitHint')}
              action={{ label: t('collection.addCards'), onClick: () => setIsQuickAddOpen(true) }}
              secondaryActions={[{ label: t('collection.importCsv'), onClick: () => fileInputRef.current?.click() }]}
            />
          ) : (
            <EmptyState
              icon={<Engraving name={view === 'wishlist' ? 'ribbon' : 'shelf'} />}
              title={view === 'wishlist' ? t('collection.emptyWishlist') : t('collection.empty')}
              description={t('collection.emptyHint')}
              action={{
                label: t('commandPalette.goToSearch'),
                // App listens for this and switches to the search tab.
                onClick: () => emitAppEvent(APP_EVENTS.navigateTab, 'search')
              }}
            />
          )}
        </div>
      </div>

      {/* The list and stack views hand their selection up here; the grid's CardItem still
          opens its own, so this only ever has one card at a time. */}
      {detailCard ? (
        <CardDetailModal
          card={detailCard}
          imageUrl={detailCard.image_uris?.normal ?? detailCard.card_faces?.[0]?.image_uris?.normal ?? ''}
          onClose={() => setDetailCard(null)}
          siblings={cards}
          onStep={setDetailCard}
          showCollectionControls
        />
      ) : null}

      {dialogState.isOpen ? (
        <CustomDialog
          isOpen={dialogState.isOpen}
          type={dialogState.type}
          title={dialogState.title}
          message={dialogState.message}
          onConfirm={dialogState.onConfirm}
          onCancel={closeDialog}
          variant={dialogState.variant}
          confirmLabel={dialogState.confirmLabel}
        />
      ) : null}
    </div>
  );
}

export default CollectionManager;

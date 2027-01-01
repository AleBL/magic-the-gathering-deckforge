import { useRef, useState, ChangeEvent } from 'react';
import CollectionQuickAdd from './CollectionQuickAdd';
import { useTranslation } from 'react-i18next';
import { LuChevronUp, LuEllipsis } from 'react-icons/lu';
import { Engraving, ExportIcon, ImportIcon, TrashIcon } from '../icons';
import { useCardSizePreference } from '../../hooks/useCardSizePreference';
import { useCollection, CollectionView } from '../../hooks/useCollection';
import { useCollectionFilters } from '../../hooks/useCollectionFilters';
import { useCollectionImportExport } from '../../hooks/useCollectionImportExport';
import { useCollectionSettings } from '../../store/useCollectionSettings';
import { getCardImageUrl } from '../../utils/cardImage';
import { clearCollection } from '../../services/collectionService';
import { MenuButton } from '../ui/MenuButton';
import CardDetailModal from '../card/CardDetailModal';
import { CollectionCards } from './CollectionCards';
import { CollectionFilters } from './CollectionFilters';
import { CollectionHeader } from './CollectionHeader';
import type { BinderLayout } from './CollectionBinderView';
import { CollectionViewOptions, type CollectionViewMode } from './CollectionViewOptions';
import { STORAGE_KEYS, readStored, writeStored } from '../../constants/storage';
import type { Card } from '../../types/Card';
import EmptyState from '../ui/EmptyState';
import { CardSkeletonGrid } from '../card/CardSkeleton';
import CustomDialog from '../ui/CustomDialog';
import BottomSheet from '../ui/BottomSheet';
import useDialog from '../../hooks/useDialog';
import { CollectionSummaryBar, CurrencyChoice } from './CollectionSummaryBar';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import { usePendingAction } from '../../hooks/usePendingAction';
import { CollectionHighlights } from './CollectionHighlights';
import { CollectionImportProgress } from './CollectionImportProgress';
import { CloseButton } from '../ui/Dialog';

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
    const stored = readStored(STORAGE_KEYS.collectionToolsOpen);
    // First visit on a phone: the summary, quick add and filters filled the first screen and
    // no card showed above the fold. They start folded there; one tap opens them.
    return stored ? stored !== 'false' : !window.matchMedia?.('(max-width: 639px)').matches;
  });

  const toggleTools = () => {
    setAreToolsOpen(!areToolsOpen);
    writeStored(STORAGE_KEYS.collectionToolsOpen, String(!areToolsOpen));
  };
  // The grid's CardItem owns its own modal; the list and stack views do not, so the tab holds
  // the selection for them.
  const [detailCard, setDetailCard] = useState<Card | null>(null);

  const { entries, visibleEntries, summary, isLoading } = useCollection(view);
  const search = useCollectionFilters(visibleEntries);
  const shown = search.matching;
  // Nothing owned yet: totals, filters and views of nothing only stood before the way to start.
  const isFirstVisit = view === 'owned' && !isLoading && summary.uniquePrintings === 0;
  const currency = useCollectionSettings((state) => state.currency);
  const setCurrency = useCollectionSettings((state) => state.setCurrency);
  const { isImporting, importProgress, exportCsv, importCsv } = useCollectionImportExport(entries);
  const { dialogState, showConfirm, closeDialog } = useDialog();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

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
          <CollectionHeader
            view={view}
            onViewChange={setView}
            ownedCount={summary.uniquePrintings}
            wishlistCount={summary.wishlistCount}
            isFirstVisit={isFirstVisit}
            isLoading={isLoading}
            onAddCards={() => setIsQuickAddOpen(true)}
          >
            {/* Import, export and clearing share one menu: the destructive one is out of the
                toolbar (DESIGN.md) and still asks, naming how much it deletes. */}
            <MenuButton
              label={t('collection.moreActions')}
              icon={<LuEllipsis className="text-xs shrink-0" aria-hidden="true" />}
              buttonClassName="secondary-button w-full px-3"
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
              className="secondary-button lg:hidden px-3"
            >
              <LuChevronUp
                className={`text-xs shrink-0 transition-transform duration-200 ${areToolsOpen ? '' : 'rotate-180'}`}
              />
              {/* Named at every width: a bare chevron did not say what it opened. The full
                  "Show/Hide…" stays the accessible name and the tooltip. */}
              <span className="truncate">{t('collection.toolsLabel')}</span>
            </button>
          </CollectionHeader>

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
              <CloseButton onClick={() => setIsQuickAddOpen(false)} className="-my-2" />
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

          {isImporting && <CollectionImportProgress progress={importProgress} />}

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
            <CollectionFilters
              search={search}
              entries={entries}
              cardSize={cardSize}
              onCardSizeChange={viewMode === 'grid' ? setCardSize : undefined}
            >
              {/* The highlights above hold the totals when they stand there. */}
              {hasHighlights ? (
                <CurrencyChoice currency={currency} onChange={setCurrency} className="lg:hidden" />
              ) : (
                totals
              )}
            </CollectionFilters>
          </div>

          {/* Skeletons while IndexedDB answers, or a full collection reads as empty. */}
          {isLoading ? (
            <CardSkeletonGrid count={14} />
          ) : shown.length > 0 || (viewMode === 'checklist' && search.setCode) ? (
            <CollectionCards
              view={view}
              viewMode={viewMode}
              entries={shown}
              allEntries={entries}
              matchesCard={search.matchesCard}
              setCode={search.setCode}
              cardSize={cardSize}
              currency={currency}
              binderLayout={binderLayout}
              scrollRef={scrollRef}
              onSelectCard={setDetailCard}
            />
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
          imageUrl={getCardImageUrl(detailCard)}
          onClose={() => setDetailCard(null)}
          siblings={shown.map((entry) => entry.card)}
          onStep={setDetailCard}
          showCollectionControls
        />
      ) : null}

      <CustomDialog {...dialogState} onCancel={closeDialog} />
    </div>
  );
}

export default CollectionManager;

import { lazy, ReactNode, Suspense, useCallback, useId, useMemo, useRef } from 'react';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import { useTranslation } from 'react-i18next';
import { LuLayers } from 'react-icons/lu';
import { Card } from '../../types/Card';
import { Deck, DeckFormat, DeckRelatedToken } from '../../types/Deck';
import { CardSize } from '../../types';
import { validateDeck } from '../../utils/deckValidator';
import { useDeckPreviewState } from '../../hooks/useDeckPreviewState';
import { DeckFormatType, DeckZone } from '../../types/enums';
import { useTokenHandlers } from '../../hooks/useTokenHandlers';
import { dispatchPendingAction, usePendingAction } from '../../hooks/usePendingAction';
import EmptyState from '../ui/EmptyState';
import DeckValidationBadge from './DeckValidationBadge';
import DeckFloatingPreview from '../deck/DeckFloatingPreview';
import DeckActionBar from '../deck/DeckActionBar';
import DeckNotesEditor from '../deck/DeckNotesEditor';
import { DeckPreviewShell } from '../deck/DeckPreviewShell';
import { SavedDeckHeader, WorkingDeckHeader } from '../deck/DeckPreviewHeaders';
import { DeckDisplayOptions } from '../deck/DeckDisplayOptions';
import { DeckViewSwitch } from '../deck/DeckViewSwitch';
import { DeckStatsFilteredCards } from '../deck/DeckStatsFilteredCards';
import { DeckCollectionSummary } from '../deck/DeckCollectionSummary';
import CardDetailModal from '../card/CardDetailModal';
import DeckPreviewOverlays from './DeckPreviewOverlays';
import { createPortal } from 'react-dom';
import { useEditorPane } from './editorPaneContext';
import { DeckPreviewNoteTabs, noteTabId } from './DeckPreviewNoteTabs';
import { DeckPreviewZoneCards } from './DeckPreviewZoneCards';
import { useDeckStore } from '../../store/useDeckStore';
import { DeckCurveStrip } from './DeckCurveStrip';

const DeckStats = lazy(() => import('../stats/DeckStats'));

interface DeckPreviewProps {
  selectedDeck: Deck | null;
  currentDeck: Card[];
  cardSize: CardSize;
  editingDeckId: string | null;
  editingDeckNotes?: string;
  onUpdateNotes?: (notes: string) => void;
  onUpdateCardZone?: (cardId: string, zone: DeckZone) => void;
  onLoadDeckToEdit: (
    id: string,
    name: string,
    format: DeckFormat,
    cards: Card[],
    notes?: string,
    relatedTokens?: DeckRelatedToken[]
  ) => void;
  onDeselectDeck: () => void;
  onAddToDeck: (card: Card) => void;
  onRemoveFromDeck: (card: Card) => void;
  onToggleCommander: (card: Card) => void;
  activeFormat?: DeckFormat;
  showToast: (text: string) => void;
  onCardSizeChange?: (size: CardSize) => void;
  onSaveNotesDirectly?: (deckId: string, notes: string) => void;
  onApplySuggestedLands?: (landCounts: Record<string, number>) => void;
  onUpdateCard?: (updatedCard: Card) => void;
  onSaveTokens?: (deckId: string, tokens: DeckRelatedToken[]) => void;
  deckRelatedTokens?: DeckRelatedToken[];
  /** A saved deck's version history and the contents-page toggle, shown in its action row. */
  onOpenHistory?: () => void;
  onToggleDeckList?: () => void;
  isDeckListShown?: boolean;
}

/** The editor's analysis, rendered into the left pane when that pane shows it. */
function EditorPaneAnalysis({
  cards,
  onApplySuggestedLands,
  renderFilteredCards
}: {
  cards: Card[];
  onApplySuggestedLands?: (landCounts: Record<string, number>) => void;
  renderFilteredCards: (cards: Card[]) => ReactNode;
}) {
  const { t } = useTranslation();
  const pane = useEditorPane();
  if (!pane || pane.leftView !== 'analysis' || !pane.analysisSlot) return null;
  return createPortal(
    <Suspense fallback={<div className="p-8 text-center text-fg-muted">{t('common.loading')}...</div>}>
      <DeckStats
        currentDeck={cards}
        onApplySuggestedLands={onApplySuggestedLands}
        renderFilteredCards={renderFilteredCards}
      />
    </Suspense>,
    pane.analysisSlot
  );
}

function DeckPreview({
  selectedDeck,
  currentDeck,
  cardSize,
  editingDeckId,
  editingDeckNotes = '',
  onUpdateNotes,
  onUpdateCardZone,
  onLoadDeckToEdit,
  onDeselectDeck,
  onAddToDeck,
  onRemoveFromDeck,
  onToggleCommander,
  activeFormat,
  showToast,
  onCardSizeChange,
  onSaveNotesDirectly,
  onApplySuggestedLands,
  onUpdateCard,
  onSaveTokens,
  deckRelatedTokens,
  onOpenHistory,
  onToggleDeckList,
  isDeckListShown
}: DeckPreviewProps) {
  const { t } = useTranslation();
  const editingDeckName = useDeckStore((state) => state.editingDeck.deckName);
  // While editing, the deck lives in a narrow pane, so stats open in a wide
  // modal instead of the cramped inline tab.

  const {
    viewMode,
    setViewMode,
    hoveredCard,
    mousePos,
    isPlaytestOpen,
    setIsPlaytestOpen,
    isProxyPrintOpen,
    setIsProxyPrintOpen,
    activeNoteTab,
    setActiveNoteTab,
    activeZone,
    setActiveZone,
    selectedTokenForView,
    setSelectedTokenForView,
    groupBy,
    setGroupBy,
    sortBy,
    setSortBy,
    isDisplaySettingsOpen,
    setIsDisplaySettingsOpen,
    activeCards,
    commanders,
    activeTokens,
    groupedCards,
    zoneCounts,
    handleHoverEnter,
    handleHoverMove,
    handleHoverLeave
  } = useDeckPreviewState({ selectedDeck, currentDeck, activeFormat, deckRelatedTokens });

  // Passed to two memoised CardGrids. Built inline it was a fresh array on every
  // render, which fails memo's shallow compare and re-rendered both grids — and every
  // memoised CardItem inside them — on any unrelated DeckPreview state change.
  const activeTokenCards = useMemo(() => activeTokens.map((token) => token.tokenCard), [activeTokens]);

  const { handleDeleteTokenCard, handleAddTokenCardCopy, handleUpdateTokenCard } = useTokenHandlers({
    activeTokens,
    selectedDeckId: selectedDeck?.id,
    editingDeckId,
    onSaveTokens,
    manualAdditionLabel: t('common.manualAddition'),
    setSelectedTokenForView
  });

  const handleTokensLoaded = useCallback(
    (tokens: DeckRelatedToken[]) => {
      if (selectedDeck && onSaveTokens) {
        onSaveTokens(selectedDeck.id, tokens);
      } else if (onSaveTokens) {
        onSaveTokens(editingDeckId || '', tokens);
      }
    },
    [selectedDeck, onSaveTokens, editingDeckId]
  );

  const handleClosePlaytest = useCallback(() => setIsPlaytestOpen(false), [setIsPlaytestOpen]);
  const handleCloseProxyPrint = useCallback(() => setIsProxyPrintOpen(false), [setIsProxyPrintOpen]);
  const handleCloseTokenModal = useCallback(() => setSelectedTokenForView(null), [setSelectedTokenForView]);
  const handleOpenPlaytest = useCallback(() => setIsPlaytestOpen(true), [setIsPlaytestOpen]);
  const handleOpenProxyPrint = useCallback(() => setIsProxyPrintOpen(true), [setIsProxyPrintOpen]);

  usePendingAction({
    'playtest-deck': handleOpenPlaytest,
    'print-proxies': handleOpenProxyPrint
  });

  const handleLoadSelectedDeckToEdit = useCallback(() => {
    if (selectedDeck) {
      onLoadDeckToEdit(
        selectedDeck.id,
        selectedDeck.name,
        selectedDeck.format || DeckFormatType.FREEFORM,
        selectedDeck.cards,
        selectedDeck.notes,
        selectedDeck.relatedTokens
      );
    }
  }, [selectedDeck, onLoadDeckToEdit]);

  const renderStatsFilteredCards = (filteredCards: Card[]) => (
    <DeckStatsFilteredCards
      filteredCards={filteredCards}
      selectedDeck={selectedDeck}
      activeFormat={activeFormat}
      viewMode={viewMode}
      groupBy={groupBy}
      sortBy={sortBy}
      cardSize={cardSize}
      commanders={commanders}
      onHoverEnter={handleHoverEnter}
      onHoverMove={handleHoverMove}
      onHoverLeave={handleHoverLeave}
      onRemoveFromDeck={onRemoveFromDeck}
      onAddToDeck={onAddToDeck}
      onAddTokenToDeck={handleAddTokenCardCopy}
      onToggleCommander={onToggleCommander}
      onUpdateCard={onUpdateCard}
      onUpdateCardZone={onUpdateCardZone}
    />
  );

  const renderCards = (isRemovable: boolean) => (
    <DeckPreviewZoneCards
      zoneCounts={zoneCounts}
      activeZone={activeZone}
      onZoneChange={setActiveZone}
      onUpdateCardZone={onUpdateCardZone}
      activeCards={activeCards}
      deckRelatedTokens={deckRelatedTokens}
      selectedDeckRelatedTokens={selectedDeck?.relatedTokens}
      onTokensLoaded={handleTokensLoaded}
      onTokenClick={setSelectedTokenForView}
      isRemovable={isRemovable}
      viewMode={viewMode}
      groupedCards={groupedCards}
      cardSize={cardSize}
      deckFormat={selectedDeck ? selectedDeck.format : activeFormat}
      commanders={commanders}
      onHoverEnter={handleHoverEnter}
      onHoverMove={handleHoverMove}
      onHoverLeave={handleHoverLeave}
      onRemoveFromDeckTokenAware={activeZone === 'tokens' ? handleDeleteTokenCard : onRemoveFromDeck}
      onAddToDeckTokenAware={activeZone === 'tokens' ? handleAddTokenCardCopy : onAddToDeck}
      onAddTokenToDeck={handleAddTokenCardCopy}
      onUpdateCardTokenAware={activeZone === 'tokens' ? handleUpdateTokenCard : onUpdateCard}
      onToggleCommander={onToggleCommander}
    />
  );

  /**
   * One return for both cases. What actually differs between a saved deck and the working deck
   * is the header, where stats are shown, whether cards can be removed, and the empty state —
   * everything else was written out twice and had already started to drift.
   */
  const deckCards = selectedDeck ? selectedDeck.cards : currentDeck;
  const deckFormat = selectedDeck
    ? selectedDeck.format || DeckFormatType.FREEFORM
    : activeFormat || DeckFormatType.FREEFORM;
  // A saved deck always shows its summary; the working deck only once it holds something.
  const showSummary = Boolean(selectedDeck) || currentDeck.length > 0;
  // In the two-pane editor the analysis takes the left pane, beside the deck, so the deck's own
  // tabs are Cards and Notes; a "stats" tab left over from the saved-deck view shows the cards.
  const editorPane = useEditorPane();
  const analysisInPane = !selectedDeck && Boolean(editingDeckId) && editorPane !== null;
  const shownNoteTab = analysisInPane && activeNoteTab === 'stats' ? 'cards' : activeNoteTab;
  const noteTabsId = useId();
  // A saved deck keeps Playtest and Edit in view and everything else in one More menu, the view
  // options included: their panel hangs from that menu's button.
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const notePanelId = `${noteTabsId}-panel`;
  const validation = validateDeck(deckCards, deckFormat);

  return (
    <DeckPreviewShell
      layout={!selectedDeck && editingDeckId ? 'editing' : 'inline'}
      header={
        selectedDeck ? (
          <SavedDeckHeader deck={selectedDeck} isValid={validation.isValid} />
        ) : (
          <WorkingDeckHeader
            isEditing={Boolean(editingDeckId)}
            cardCount={activeCards.length}
            deckName={editingDeckName}
          />
        )
      }
      controls={
        showSummary ? (
          <>
            {/* A saved deck's views, in reach in its header from xl; below, in More › View. */}
            <DeckViewSwitch viewMode={viewMode} setViewMode={setViewMode} isShown={selectedDeck !== null} />
            <DeckDisplayOptions
              viewMode={viewMode}
              setViewMode={setViewMode}
              groupBy={groupBy}
              setGroupBy={setGroupBy}
              sortBy={sortBy}
              setSortBy={setSortBy}
              cardSize={cardSize}
              onCardSizeChange={onCardSizeChange}
              isOpen={isDisplaySettingsOpen}
              setIsOpen={setIsDisplaySettingsOpen}
              anchorRef={selectedDeck ? moreButtonRef : undefined}
            />
            <DeckActionBar
              cards={activeCards}
              showToast={showToast}
              onPlaytest={handleOpenPlaytest}
              onPrintProxies={handleOpenProxyPrint}
              {...(selectedDeck
                ? {
                    selectedDeck,
                    onLoadDeckToEdit: handleLoadSelectedDeckToEdit,
                    onDeselectDeck,
                    onOpenHistory,
                    onToggleDeckList,
                    isDeckListShown,
                    onOpenDisplaySettings: () => setIsDisplaySettingsOpen(true),
                    moreButtonRef
                  }
                : {})}
            />
          </>
        ) : null
      }
    >
      {showSummary ? (
        <div className="mb-4 flex flex-col gap-2 empty:hidden">
          <DeckValidationBadge validation={validation} formatKey={deckFormat} hideWhenValid={Boolean(selectedDeck)} />
          <DeckCollectionSummary cards={deckCards} />
        </div>
      ) : null}

      {/* While building, the curve and the counts stay above the list. */}
      {analysisInPane && activeCards.length > 0 ? <DeckCurveStrip cards={activeCards} /> : null}

      <DeckPreviewNoteTabs
        activeNoteTab={shownNoteTab}
        hideAnalysis={analysisInPane}
        idPrefix={noteTabsId}
        panelId={notePanelId}
        onSelectCardsTab={() => setActiveNoteTab('cards')}
        onSelectStatsTab={() => setActiveNoteTab('stats')}
        onSelectNotesTab={() => setActiveNoteTab('notes')}
      />

      <div role="tabpanel" id={notePanelId} aria-labelledby={noteTabId(noteTabsId, shownNoteTab)}>
        {shownNoteTab === 'notes' ? (
          selectedDeck ? (
            <DeckNotesEditor
              initialNotes={selectedDeck.notes || ''}
              isEditable={true}
              onSave={(notes) => onSaveNotesDirectly?.(selectedDeck.id, notes)}
            />
          ) : (
            <DeckNotesEditor initialNotes={editingDeckNotes} isEditable={true} onSave={onUpdateNotes} />
          )
        ) : shownNoteTab === 'stats' ? (
          /* Inline for a saved deck and for the draft. Only the two-pane editor sends the tab
           to a modal instead (see onSelectStatsTab), where the list beside it has no room. */
          <Suspense fallback={<div className="p-8 text-center text-fg-muted">{t('common.loading')}...</div>}>
            <DeckStats
              currentDeck={activeCards}
              deckId={selectedDeck?.id}
              renderFilteredCards={renderStatsFilteredCards}
            />
          </Suspense>
        ) : !selectedDeck && currentDeck.length === 0 ? (
          <EmptyState
            icon={<LuLayers />}
            title={t('deck.emptyDeck')}
            description={t('deck.addCardsMessage')}
            action={{
              label: t('search.searchForCards'),
              onClick: () => {
                // In the two-pane editor the search is already on screen, so focus it there.
                // Outside it there is no search pane to focus: go to the search tab instead.
                if (editingDeckId) dispatchPendingAction('focus-search');
                else emitAppEvent(APP_EVENTS.navigateTab, 'search');
              }
            }}
            secondaryActions={[
              { label: t('deck.importDeck'), onClick: () => dispatchPendingAction('import-deck-text') },
              { label: t('deck.trySampleDeck'), onClick: () => dispatchPendingAction('import-sample-deck') }
            ]}
          />
        ) : (
          // Only the working deck's cards can be removed from here.
          renderCards(!selectedDeck)
        )}
      </div>

      {analysisInPane ? (
        <EditorPaneAnalysis
          cards={activeCards}
          onApplySuggestedLands={onApplySuggestedLands}
          renderFilteredCards={renderStatsFilteredCards}
        />
      ) : null}

      {viewMode === 'list' && shownNoteTab === 'cards' && hoveredCard ? (
        <DeckFloatingPreview card={hoveredCard} mousePos={mousePos} />
      ) : null}

      <DeckPreviewOverlays
        cards={activeCards}
        isPlaytestOpen={isPlaytestOpen}
        onClosePlaytest={handleClosePlaytest}
        isProxyPrintOpen={isProxyPrintOpen}
        onCloseProxyPrint={handleCloseProxyPrint}
        deckFormat={selectedDeck ? selectedDeck.format || DeckFormatType.FREEFORM : activeFormat}
        deckName={selectedDeck?.name}
        deckRelatedTokens={selectedDeck ? deckRelatedTokens || selectedDeck.relatedTokens : deckRelatedTokens}
      />

      {selectedTokenForView ? (
        <CardDetailModal
          card={selectedTokenForView}
          imageUrl={
            selectedTokenForView.image_uris?.normal || selectedTokenForView.card_faces?.[0]?.image_uris?.normal || ''
          }
          onClose={handleCloseTokenModal}
          isDeckCard={true}
          isToken={true}
          deckCards={activeTokenCards}
          deckRelatedTokens={activeTokens}
          // A saved deck's tokens are read-only here; the working deck's can be edited.
          isEditMode={!selectedDeck}
          {...(selectedDeck
            ? {}
            : {
                onSelectPrint: handleUpdateTokenCard,
                onRemoveFromDeck: handleDeleteTokenCard,
                onAddToDeck: handleAddTokenCardCopy,
                onAddTokenToDeck: handleAddTokenCardCopy
              })}
        />
      ) : null}
    </DeckPreviewShell>
  );
}

export default DeckPreview;

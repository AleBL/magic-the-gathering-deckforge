import { ComponentProps, lazy, ReactNode, Suspense, useCallback, useId, useMemo, useRef, useState } from 'react';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import { useTranslation } from 'react-i18next';
import { Engraving } from '../icons';
import { Card } from '../../types/Card';
import { Deck, DeckFormat, DeckRelatedToken } from '../../types/Deck';
import { CardSize } from '../../types';
import type { AnalysisChapter } from '../stats/analysisChapters';
import { mainDeckOf } from '../../utils/sampleHand';
import { validateDeck } from '../../utils/deckValidator';
import { useDeckPreviewState } from '../../hooks/useDeckPreviewState';
import { DeckFormatType, DeckZone } from '../../types/enums';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTokenHandlers } from '../../hooks/useTokenHandlers';
import { dispatchPendingAction, usePendingAction } from '../../hooks/usePendingAction';
import EmptyState from '../ui/EmptyState';
import { DeckNotices } from './DeckNotices';
import DeckFloatingPreview from '../deck/DeckFloatingPreview';
import DeckActionBar from '../deck/DeckActionBar';
import DeckNotesEditor from '../deck/DeckNotesEditor';
import { DeckPreviewShell } from '../deck/DeckPreviewShell';
import { SavedDeckHeader, WorkingDeckHeader } from '../deck/DeckPreviewHeaders';
import { DeckDisplayOptions } from '../deck/DeckDisplayOptions';
import { DeckViewSwitch } from '../deck/DeckViewSwitch';
import { DeckStatsFilteredCards } from '../deck/DeckStatsFilteredCards';
import CardDetailModal from '../card/CardDetailModal';
import DeckPreviewOverlays from './DeckPreviewOverlays';
import { createPortal } from 'react-dom';
import { useEditorPane } from './editorPaneContext';
import { DeckPreviewNoteTabs, noteTabId } from './DeckPreviewNoteTabs';
import { DeckPreviewZoneCards } from './DeckPreviewZoneCards';
import { useDeckStore } from '../../store/useDeckStore';
import { DeckCurveStrip } from './DeckCurveStrip';
import { PageSkeleton } from '../ui/PageSkeleton';
import { DeckReady } from './DeckReady';

/** A stored deck's notes are written once the typing rests; the editor's own autosave waits by itself. */
const NOTES_SAVE_DELAY_MS = 500;

const DeckStats = lazy(() => import('../stats/DeckStats'));

interface DeckPreviewProps {
  selectedDeck: Deck | null;
  currentDeck: Card[];
  cardSize: CardSize;
  editingDeckId: string | null;
  editingDeckNotes?: string;
  /** The edited deck's chosen cover, as last stored. */
  editingCover?: Pick<Deck, 'coverCardId' | 'coverFocus'>;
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
  if (cards.length === 0) {
    return createPortal(
      <EmptyState
        icon={<Engraving name="curve" />}
        title={t('deck.analysisEmptyTitle')}
        description={t('deck.analysisEmptyDescription')}
        // Quiet: the deck page beside it already has the one red "Search cards".
        secondaryActions={[{ label: t('search.searchForCards'), onClick: pane.openSearch }]}
      />,
      pane.analysisSlot
    );
  }
  return createPortal(
    <Suspense fallback={<PageSkeleton />}>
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
  editingCover,
  onUpdateNotes,
  onUpdateCardZone,
  onLoadDeckToEdit,
  onDeselectDeck,
  onAddToDeck,
  onRemoveFromDeck,
  onToggleCommander,
  activeFormat,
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
  // What a hand is drawn from and a curve is about: the sideboard and the maybes are not.
  const mainCards = useMemo(() => mainDeckOf(activeCards), [activeCards]);
  const activeTokenCards = useMemo(() => activeTokens.map((token) => token.tokenCard), [activeTokens]);

  const { handleDeleteTokenCard, handleAddTokenCardCopy, handleUpdateTokenCard } = useTokenHandlers({
    activeTokens,
    selectedDeckId: selectedDeck?.id,
    editingDeckId,
    onSaveTokens,
    manualAdditionLabel: t('common.manualAddition'),
    setSelectedTokenForView
  });

  // From sm the zones sit at the end of the Cards / Analysis / Notes row; a phone keeps their own
  // row, which stays pinned under the header.
  const [zoneSlot, setZoneSlot] = useState<HTMLDivElement | null>(null);
  const hasZoneSlot = useMediaQuery('(min-width: 640px)');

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

  const renderCards = (
    isRemovable: boolean,
    editor?: Pick<ComponentProps<typeof DeckPreviewZoneCards>, 'notes' | 'emptyState'>
  ) => (
    <DeckPreviewZoneCards
      {...editor}
      zoneSlot={hasZoneSlot ? zoneSlot : null}
      zoneCounts={zoneCounts}
      activeZone={activeZone}
      onZoneChange={(zone) => {
        setActiveNoteTab('cards');
        setActiveZone(zone);
      }}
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
  const shownDeck = selectedDeck ?? { ...editingCover, cards: currentDeck, format: activeFormat };
  const deckCards = shownDeck.cards;
  const deckFormat = shownDeck.format || DeckFormatType.FREEFORM;
  // A saved deck always shows its summary; the working deck only once it holds something.
  const showSummary = Boolean(selectedDeck) || currentDeck.length > 0;
  // In the two-pane editor the analysis takes the left pane, beside the deck, so the deck's own
  // tabs are Cards and Notes; a "stats" tab left over from the saved-deck view shows the cards.
  const editorPane = useEditorPane();
  const isEditing = !selectedDeck && Boolean(editingDeckId);
  const analysisInPane = isEditing && editorPane !== null;
  const shownNoteTab = analysisInPane && activeNoteTab === 'stats' ? 'cards' : activeNoteTab;
  // Over its analysis and its notes a saved deck keeps one line of header: the page is for them.
  const isFolded = selectedDeck !== null && shownNoteTab !== 'cards';
  const [firstChapter, setFirstChapter] = useState<AnalysisChapter>('doctor');
  const noteTabsId = useId();
  // Playtest (and a saved deck's Edit) stay in view and everything else is in one More menu, the
  // view options included: their panel hangs from that menu's button.
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const notePanelId = `${noteTabsId}-panel`;
  const validation = validateDeck(deckCards, deckFormat);

  const editingNotes = (
    <DeckNotesEditor key={editingDeckId} initialNotes={editingDeckNotes} onSave={(notes) => onUpdateNotes?.(notes)} />
  );
  const emptyDeckNote = (
    <EmptyState
      icon={<Engraving name="grimoire" />}
      title={t('deck.emptyDeck')}
      description={t('deck.emptyDeckHint')}
      action={{
        label: t('search.searchForCards'),
        onClick: () => {
          // The editor has its own search: show it and put the cursor there.
          // Outside it there is no search pane to focus: go to the search tab instead.
          if (editorPane) {
            editorPane.openSearch();
            dispatchPendingAction('focus-search');
          } else emitAppEvent(APP_EVENTS.navigateTab, 'search');
        }
      }}
      secondaryActions={[
        { label: t('deck.importDeck'), onClick: () => dispatchPendingAction('import-deck-text') },
        { label: t('deck.trySampleDeck'), onClick: () => dispatchPendingAction('import-sample-deck') }
      ]}
    />
  );

  // A saved deck's views, in reach from xl; below, in More › View.
  const views = (
    <DeckViewSwitch viewMode={viewMode} setViewMode={setViewMode} isShown={selectedDeck !== null && !isFolded} />
  );
  const notices = {
    isShown: showSummary && !isFolded,
    deck: selectedDeck,
    cards: deckCards,
    validation,
    formatKey: deckFormat
  };

  return (
    <DeckPreviewShell
      layout={isEditing ? 'editing' : 'inline'}
      compact={isFolded}
      header={
        selectedDeck ? (
          <SavedDeckHeader
            deck={selectedDeck}
            isValid={validation.isValid}
            compact={isFolded}
            notices={<DeckNotices slot="header" {...notices} />}
            onClose={onDeselectDeck}
            onOpenChapter={(chapter) => {
              setFirstChapter(chapter);
              setActiveNoteTab('stats');
            }}
          />
        ) : (
          <WorkingDeckHeader
            isEditing={Boolean(editingDeckId)}
            cardCount={mainDeckOf(activeCards).length}
            deckName={editingDeckName}
            cover={{ ...editingCover, cards: activeCards }}
          />
        )
      }
      controls={
        // An empty deck in the editor still has its history to go back to.
        showSummary || editingDeckId ? (
          <>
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
              anchorRef={moreButtonRef}
            />
            <DeckActionBar
              cards={activeCards}
              onPlaytest={handleOpenPlaytest}
              onPrintProxies={handleOpenProxyPrint}
              onOpenHistory={onOpenHistory}
              onOpenDisplaySettings={() => setIsDisplaySettingsOpen(true)}
              moreButtonRef={moreButtonRef}
              {...(selectedDeck
                ? {
                    selectedDeck,
                    onLoadDeckToEdit: handleLoadSelectedDeckToEdit,
                    onToggleDeckList,
                    isDeckListShown
                  }
                : {})}
            />
            {views}
          </>
        ) : null
      }
    >
      <DeckNotices slot="page" {...notices} />
      <DeckReady key={editingDeckId} isBuilding={!selectedDeck} isValid={validation.isValid} format={activeFormat} />

      {/* While building, the curve and the counts stay above the list. */}
      {analysisInPane && activeCards.length > 0 ? <DeckCurveStrip cards={mainCards} /> : null}

      {analysisInPane ? (
        // One row of tabs while building: the zones, and the notes after them.
        renderCards(true, {
          notes: {
            isOpen: shownNoteTab === 'notes',
            onOpen: () => setActiveNoteTab('notes'),
            content: editingNotes
          },
          emptyState: currentDeck.length === 0 ? emptyDeckNote : undefined
        })
      ) : (
        <>
          <DeckPreviewNoteTabs
            activeNoteTab={shownNoteTab}
            idPrefix={noteTabsId}
            panelId={notePanelId}
            onSelectCardsTab={() => setActiveNoteTab('cards')}
            onSelectStatsTab={() => {
              setFirstChapter('doctor');
              setActiveNoteTab('stats');
            }}
            onSelectNotesTab={() => setActiveNoteTab('notes')}
            zoneSlotRef={setZoneSlot}
          />

          <div role="tabpanel" id={notePanelId} aria-labelledby={noteTabId(noteTabsId, shownNoteTab)}>
            {shownNoteTab === 'notes' ? (
              selectedDeck ? (
                <DeckNotesEditor
                  key={selectedDeck.id}
                  initialNotes={selectedDeck.notes || ''}
                  onSave={(notes) => onSaveNotesDirectly?.(selectedDeck.id, notes)}
                  saveDelay={NOTES_SAVE_DELAY_MS}
                />
              ) : (
                editingNotes
              )
            ) : shownNoteTab === 'stats' ? (
              <Suspense fallback={<PageSkeleton />}>
                <DeckStats
                  currentDeck={mainCards}
                  deckId={selectedDeck?.id}
                  firstChapter={firstChapter}
                  renderFilteredCards={renderStatsFilteredCards}
                />
              </Suspense>
            ) : !selectedDeck && currentDeck.length === 0 ? (
              emptyDeckNote
            ) : (
              // Only the working deck's cards can be removed from here.
              renderCards(!selectedDeck)
            )}
          </div>
        </>
      )}
      {analysisInPane ? (
        <EditorPaneAnalysis
          cards={mainCards}
          onApplySuggestedLands={onApplySuggestedLands}
          renderFilteredCards={renderStatsFilteredCards}
        />
      ) : null}

      {viewMode === 'list' && shownNoteTab !== 'notes' && hoveredCard ? (
        <DeckFloatingPreview card={hoveredCard} mousePos={mousePos} />
      ) : null}

      <DeckPreviewOverlays
        cards={activeCards}
        coverCardId={shownDeck.coverCardId}
        isPlaytestOpen={isPlaytestOpen}
        onClosePlaytest={handleClosePlaytest}
        isProxyPrintOpen={isProxyPrintOpen}
        onCloseProxyPrint={handleCloseProxyPrint}
        deckFormat={deckFormat}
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

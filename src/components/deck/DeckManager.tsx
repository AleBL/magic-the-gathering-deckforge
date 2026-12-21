import { useState, useMemo, useCallback, useRef, useEffect, ChangeEvent } from 'react';
import { tagsInUse } from '../../utils/deckTags';
import DeckTagsDialog from './DeckTagsDialog';
import DeckCompareModal from './DeckCompareModal';
import { SAMPLE_DECK_TEXT } from '../../constants/sampleDeck';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { validateDeck } from '../../utils/deckValidator';
import { formatLabelKey } from '../../utils/formatLabel';
import { Card } from '../../types/Card';
import { Deck, DeckFormat, DeckRelatedToken } from '../../types/Deck';
import { DeckFormatType } from '../../types/enums';
import { ShowToastFn } from '../../types/Toast';
import DeckPreview from './DeckPreview';
import DeckEditWorkspace from './DeckEditWorkspace';
import CardSearch from '../card/CardSearch';
import { useDeckStore } from '../../store/useDeckStore';
import { useDeckActions } from '../../hooks/useDeckActions';
import useDeckManager from '../../hooks/useDeckManager';
import useDialog from '../../hooks/useDialog';
import { DeckManagerToolbar } from '../deck/DeckManagerToolbar';
import { DeckManagerModals } from '../deck/DeckManagerModals';
import { DeckManagerDeckListLayout } from '../deck/DeckManagerDeckListLayout';
import { useDeckTextImport } from '../../hooks/useDeckTextImport';
import { useSuggestedLands } from '../../hooks/useSuggestedLands';
import { useCardSizePreference } from '../../hooks/useCardSizePreference';
import { useSelectedDeckSync } from '../../hooks/useSelectedDeckSync';
import { dispatchPendingAction, usePendingAction } from '../../hooks/usePendingAction';
import { flushDeckWrite, snapshotDeck } from '../../store/deckAutosave';
import { newId } from '../../utils/id';
import DeckSaveDialog from './DeckSaveDialog';
import { DeckOpeningPage } from './DeckOpeningPage';

interface DeckManagerProps {
  readonly showToast: ShowToastFn;
}

/** "Deck saved · legal in Modern", or "· not yet legal in Modern"; freeform has no verdict. */
function finishedDeckMessage(t: TFunction, deck: Deck): string {
  if (deck.format === DeckFormatType.FREEFORM) return t('deck.deckSaved');
  const format = t(formatLabelKey(deck.format));
  return validateDeck(deck.cards, deck.format).isValid
    ? t('deck.finishedValid', { format })
    : t('deck.finishedInvalid', { format });
}

function DeckManager({ showToast }: DeckManagerProps) {
  const { t, i18n } = useTranslation();
  const [cardSize, setCardSize] = useCardSizePreference();
  const [showDeckList, setShowDeckList] = useState(true);
  // Below lg the saved-decks list is collapsed by default so the main deck
  // area gets the whole viewport; the toggle (or the navbar page menu) opens it.
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [showImportExportDropdown, setShowImportExportDropdown] = useState(false);

  const currentDeck = useDeckStore((state) => state.currentDeck);
  const deckRelatedTokens = useDeckStore((state) => state.currentDeckRelatedTokens);
  const editingDeckId = useDeckStore((state) => state.editingDeck.deckId);
  const editingDeckName = useDeckStore((state) => state.editingDeck.deckName);
  const editingDeckFormat = useDeckStore((state) => state.editingDeck.deckFormat);
  const editingDeckNotes = useDeckStore((state) => state.editingDeck.deckNotes);

  const onUpdateCardZone = useDeckStore((state) => state.updateCardZone);
  const onLoadDeckToEdit = useDeckStore((state) => state.loadDeckToEdit);
  const onCancelEdit = useDeckStore((state) => state.cancelEdit);
  const onUpdateCard = useDeckStore((state) => state.updateCard);
  const onUpdateNotes = useDeckStore((state) => state.updateNotes);
  const onToggleCommander = useDeckStore((state) => state.toggleCommander);
  const onUpdateTokens = useDeckStore((state) => state.setCurrentDeckRelatedTokens);

  const { handleAddToDeck, handleAddTokenToDeck, handleRemoveFromDeckWithToast } = useDeckActions(showToast);

  const [isTextImportOpen, setIsTextImportOpen] = useState(false);
  // "New deck": name and format first, then the same editor every other deck opens in.
  const [newDeckDraft, setNewDeckDraft] = useState<{ name: string; format: DeckFormat } | null>(null);
  const [textImportInitial, setTextImportInitial] = useState('');

  const { dialogState, showAlert, showConfirm, closeDialog } = useDialog();

  const {
    savedDecks,
    selectedDeck,
    setSelectedDeck,
    importProgress: fileImportProgress,
    saveEditedDeck,
    deleteDeck,
    exportDeck,
    exportDeckAsDec,
    exportAllDecks,
    importDeckFile,
    importSharedDeckString,
    duplicateDeck,
    saveTokensToDeck,
    setDeckCover,
    setDeckTags,
    restoreDeck,
    fileMissingCards,
    fileImportError,
    isFileImportModalOpen,
    closeFileImportModal
  } = useDeckManager(currentDeck, editingDeckId, editingDeckFormat, onCancelEdit);

  const pendingSharedDeck = useDeckStore((state) => state.pendingSharedDeck);
  const setPendingSharedDeck = useDeckStore((state) => state.setPendingSharedDeck);

  const [deckToExport, setDeckToExport] = useState<Deck | null>(null);
  const [deckForCover, setDeckForCover] = useState<Deck | null>(null);
  const [deckToCompare, setDeckToCompare] = useState<Deck | null>(null);
  const [deckForTags, setDeckForTags] = useState<Deck | null>(null);

  // Always-mounted file input for the mobile page menu's "import deck" item:
  // the toolbar's own input lives inside a dropdown that is hidden below `sm`.
  const menuImportFileInputRef = useRef<HTMLInputElement>(null);

  useSelectedDeckSync({ selectedDeck, setSelectedDeck, savedDecks, editingDeckId });

  // Import a deck handed over from a `?deck=` share link (see App). Consume the
  // payload exactly once so re-renders don't re-trigger the network import.
  useEffect(() => {
    if (!pendingSharedDeck) return;
    setPendingSharedDeck(null);
    importSharedDeckString(pendingSharedDeck);
  }, [pendingSharedDeck, setPendingSharedDeck, importSharedDeckString]);

  // Every non-empty working deck is a deck now (autosave), so its format always applies.
  const activeFormat = editingDeckFormat;

  /** The in-editor deck as a `Deck` — it has no saved counterpart until saved. */
  const buildEditingDeckSnapshot = useCallback(
    (format: DeckFormat): Deck => ({
      id: editingDeckId ?? '',
      name: editingDeckName || t('deck.unnamedDeck'),
      format,
      cards: currentDeck,
      notes: editingDeckNotes,
      relatedTokens: deckRelatedTokens,
      createdAt: new Date().toISOString()
    }),
    [editingDeckId, editingDeckName, currentDeck, editingDeckNotes, deckRelatedTokens, t]
  );

  const displayDecks = useMemo(() => {
    if (!editingDeckId) return savedDecks;
    let found = false;
    const mapped = savedDecks.map((deck) => {
      if (deck.id === editingDeckId) {
        found = true;
        return { ...deck, name: editingDeckName || deck.name, format: editingDeckFormat };
      }
      return deck;
    });

    if (!found && editingDeckId) {
      mapped.unshift(buildEditingDeckSnapshot(editingDeckFormat));
    }
    return mapped;
  }, [savedDecks, editingDeckId, editingDeckName, editingDeckFormat, buildEditingDeckSnapshot]);

  const {
    isImporting: isTextImporting,
    errorMsg: textImportErrorMsg,
    setErrorMsg: setTextErrorMsg,
    importTextDeck,
    isProgressModalOpen,
    setIsProgressModalOpen,
    importProgress: textImportProgress,
    missingCards: textMissingCards,
    finishImport: finishTextImport
  } = useDeckTextImport(
    i18n,
    editingDeckId,
    editingDeckName,
    editingDeckFormat,
    onLoadDeckToEdit,
    showToast,
    showAlert,
    setIsTextImportOpen
  );

  const { handleApplySuggestedLands } = useSuggestedLands(
    currentDeck,
    editingDeckId,
    editingDeckName,
    activeFormat,
    editingDeckNotes,
    onLoadDeckToEdit,
    showToast,
    t
  );

  const openTextImport = useCallback(() => {
    setTextErrorMsg(null);
    setTextImportInitial('');
    setIsTextImportOpen(true);
  }, [setTextErrorMsg]);

  // First run: the same import, already filled with a small real list to explore the app with.
  const openSampleImport = useCallback(() => {
    setTextErrorMsg(null);
    setTextImportInitial(SAMPLE_DECK_TEXT);
    setIsTextImportOpen(true);
  }, [setTextErrorMsg]);

  const confirmDeleteDeck = (deck: Deck) => {
    showConfirm(
      t('deck.confirmDelete'),
      t('deck.confirmDelete').replace('?', ` "${deck.name}"?`), // Or just use a specific string if available, falling back to a constructed one
      async () => {
        const deletedDeck = await deleteDeck(deck.id);
        if (deletedDeck) {
          showToast(`${deletedDeck.name} ${t('deck.deleted')}`, undefined, {
            label: t('common.undo'),
            onClick: () => {
              restoreDeck(deletedDeck);
            }
          });
        }
      },
      'danger',
      t('deck.deleteDeckAction')
    );
  };

  const handleSaveDeckNotesDirectly = async (deckId: string, notes: string) => {
    const deckToUpdate = savedDecks.find((deck: Deck) => deck.id === deckId);
    if (!deckToUpdate) return;

    const result = await saveEditedDeck(
      deckToUpdate.id,
      deckToUpdate.name,
      deckToUpdate.format,
      deckToUpdate.cards,
      notes
    );
    if (!result.success) {
      showAlert(t('common.errorTitle'), t(result.errorKey || 'deck.saveError'), 'danger');
      return;
    }
    setSelectedDeck((previousSelectedDeck: Deck | null) =>
      previousSelectedDeck && previousSelectedDeck.id === deckId
        ? { ...previousSelectedDeck, notes }
        : previousSelectedDeck
    );
    showToast(t('deck.deckSaved'));
  };

  const handleImportDeck = async (event: ChangeEvent<HTMLInputElement>) => {
    const { target } = event;
    const file = target.files?.[0];
    if (!file) return;

    await importDeckFile(file);
    target.value = '';
  };

  const handleEditDeck = useCallback(
    (
      id: string,
      name: string,
      format: DeckFormat,
      cards: Deck['cards'],
      notes?: string,
      relatedTokens?: Deck['relatedTokens']
    ) => {
      setSelectedDeck(null);
      onLoadDeckToEdit(id, name, format, cards, notes, relatedTokens);
    },
    [setSelectedDeck, onLoadDeckToEdit]
  );

  const handleLoadDeckToEdit = useCallback(
    (
      id: string,
      name: string,
      format: DeckFormat,
      cards: Deck['cards'],
      notes?: string,
      relatedTokens?: Deck['relatedTokens']
    ) => {
      setSelectedDeck(null);
      onLoadDeckToEdit(id, name, format, cards, notes, relatedTokens || selectedDeck?.relatedTokens);
    },
    [setSelectedDeck, onLoadDeckToEdit, selectedDeck]
  );

  const handleDeselectDeck = useCallback(() => {
    setSelectedDeck(null);
    setShowDeckList(true);
  }, [setSelectedDeck, setShowDeckList]);

  const handleDuplicateDeck = useCallback(
    async (deck: Deck) => {
      const copy = await duplicateDeck(deck);
      if (copy) showToast(t('deck.deckDuplicated'));
    },
    [duplicateDeck, showToast, t]
  );

  // "New deck from this": load a copy of the deck into the editor as an unsaved,
  // brand-new deck (blank id) so saving creates a separate entry.
  const handleNewDeckFromThis = useCallback(
    (deck: Deck) => {
      setSelectedDeck(null);
      onLoadDeckToEdit(
        '',
        `${deck.name} (${t('common.copy')})`,
        deck.format || DeckFormatType.FREEFORM,
        deck.cards.map((card) => ({ ...card })),
        deck.notes,
        deck.relatedTokens
      );
      showToast(t('deck.newDeckFromCopy'));
    },
    [setSelectedDeck, onLoadDeckToEdit, showToast, t]
  );

  // Done: every change is already saved, so leaving the editor just shows the deck again.
  // Done closes the editor on a verdict, so finishing a deck says where it stands.
  const handleFinishEditing = useCallback(() => {
    if (!editingDeckId) return;
    const stored = savedDecks.find((deck: Deck) => deck.id === editingDeckId);
    const snapshot = buildEditingDeckSnapshot(editingDeckFormat);
    setSelectedDeck({ ...stored, ...snapshot, createdAt: stored?.createdAt ?? new Date().toISOString() });
    onCancelEdit();
    showToast(finishedDeckMessage(t, snapshot), 'success');
  }, [
    editingDeckId,
    savedDecks,
    setSelectedDeck,
    buildEditingDeckSnapshot,
    editingDeckFormat,
    onCancelEdit,
    showToast,
    t
  ]);

  // Ctrl+S, the palette and the page menu: there is nothing left to save, so they keep a
  // version in the history instead.
  const handleSaveVersion = useCallback(async () => {
    if (!editingDeckId) return;
    const saved = await snapshotDeck(editingDeckId);
    showToast(saved ? t('deck.versionSaved') : t('deck.versionUnchanged'), saved ? 'success' : 'info');
  }, [editingDeckId, showToast, t]);

  // "Save as new" became "Duplicate": the copy is a separate deck, the open one stays open.
  const handleDuplicateEditingDeck = useCallback(async () => {
    if (!editingDeckId) return;
    await flushDeckWrite();
    const stored = savedDecks.find((deck: Deck) => deck.id === editingDeckId);
    await handleDuplicateDeck({ ...stored, ...buildEditingDeckSnapshot(editingDeckFormat) });
  }, [editingDeckId, savedDecks, handleDuplicateDeck, buildEditingDeckSnapshot, editingDeckFormat]);

  const openNewDeckDialog = useCallback(() => setNewDeckDraft({ name: '', format: DeckFormatType.FREEFORM }), []);

  // Opening the new deck in the editor is what creates it: autosave writes it (empty, named, in
  // its format) and legality applies from the first card.
  const handleCreateDeck = useCallback(() => {
    if (!newDeckDraft) return;
    setSelectedDeck(null);
    onLoadDeckToEdit(newId(), newDeckDraft.name.trim() || t('deck.unnamedDeck'), newDeckDraft.format, [], '', []);
    setNewDeckDraft(null);
  }, [newDeckDraft, setSelectedDeck, onLoadDeckToEdit, t]);

  // Below lg the contents and an open deck are each a page: opening a deck, or going back to the
  // contents, starts the new page at its top.
  const handleSelectDeck = useCallback(
    (deck: Deck | null) => {
      setSelectedDeck(deck);
      if (window.matchMedia('(max-width: 1023px)').matches) {
        requestAnimationFrame(() => {
          document.querySelector('.workspace-body')?.scrollTo({ top: 0 });
          window.scrollTo({ top: 0 });
        });
      }
    },
    [setSelectedDeck]
  );

  // A deck picked in the command palette. The palette switched to this tab first, so the
  // request may arrive before the saved decks have loaded: it waits for them, and a deck that
  // no longer exists is dropped once they have.
  const pendingOpenDeckId = useDeckStore((state) => state.pendingOpenDeckId);
  const setPendingOpenDeckId = useDeckStore((state) => state.setPendingOpenDeckId);
  useEffect(() => {
    if (!pendingOpenDeckId || savedDecks.length === 0) return;
    setPendingOpenDeckId(null);
    const deck = savedDecks.find((candidate) => candidate.id === pendingOpenDeckId);
    if (deck) handleSelectDeck(deck);
  }, [pendingOpenDeckId, savedDecks, setPendingOpenDeckId, handleSelectDeck]);

  // Keyboard shortcuts, command palette and the mobile page menu all arrive here.
  usePendingAction({
    'save-deck': handleSaveVersion,
    'save-deck-as-new': handleDuplicateEditingDeck,
    'finish-editing': handleFinishEditing,
    'new-deck': openNewDeckDialog,
    'export-deck': () => {
      // Export the deck on screen: the saved deck being viewed, else the
      // deck being worked on (saved deck when editing / temporary snapshot).
      if (selectedDeck) {
        setDeckToExport(selectedDeck);
      } else if (currentDeck.length > 0) {
        setDeckToExport(buildEditingDeckSnapshot(activeFormat));
      }
    },
    'export-all-decks': exportAllDecks,
    'open-suggestions': () => {
      if (editingDeckId && currentDeck.length > 0) setIsSuggestionsOpen(true);
    },
    'import-deck-text': openTextImport,
    'import-sample-deck': openSampleImport,
    'import-deck-file': () => menuImportFileInputRef.current?.click(),
    'edit-selected-deck': () => {
      if (!selectedDeck) return;
      handleLoadDeckToEdit(
        selectedDeck.id,
        selectedDeck.name,
        selectedDeck.format || DeckFormatType.FREEFORM,
        selectedDeck.cards,
        selectedDeck.notes,
        selectedDeck.relatedTokens
      );
    },
    'show-saved-decks': () => {
      setShowDeckList(true);
      handleSelectDeck(null);
    },
    'open-history': () => setIsHistoryOpen(true),
    // The open deck's More menu carries the same deck actions as its entry in the contents.
    'duplicate-selected-deck': () => {
      if (selectedDeck) void handleDuplicateDeck(selectedDeck);
    },
    'new-from-selected-deck': () => {
      if (selectedDeck) handleNewDeckFromThis(selectedDeck);
    },
    'cover-selected-deck': () => {
      if (selectedDeck) setDeckForCover(selectedDeck);
    },
    'tag-selected-deck': () => {
      if (selectedDeck) setDeckForTags(selectedDeck);
    },
    'compare-selected-deck': () => {
      if (selectedDeck) setDeckToCompare(selectedDeck);
    },
    'delete-selected-deck': () => {
      if (selectedDeck) confirmDeleteDeck(selectedDeck);
    },
    'toggle-deck-list': () => setShowDeckList((visible) => !visible)
  });

  const handleSaveTokens = useCallback(
    (deckId: string, tokens: DeckRelatedToken[]) => {
      onUpdateTokens(tokens);
      saveTokensToDeck(deckId, tokens);
    },
    [onUpdateTokens, saveTokensToDeck]
  );

  const handleToggleCommander = useCallback(
    (card: Card) => {
      onToggleCommander(card.id);
    },
    [onToggleCommander]
  );

  // Shared between the standalone preview column and the two-pane editor's right side.
  // With no deck open, the right page offers the recent decks and the ways to start one.
  const showOpeningPage = !selectedDeck && !editingDeckId && currentDeck.length === 0;
  const deckPreviewElement = showOpeningPage ? (
    <DeckOpeningPage
      decks={savedDecks}
      onSelectDeck={handleSelectDeck}
      onNewDeck={openNewDeckDialog}
      onImport={openTextImport}
      onSample={openSampleImport}
    />
  ) : (
    <DeckPreview
      selectedDeck={selectedDeck}
      currentDeck={currentDeck}
      cardSize={cardSize}
      editingDeckId={editingDeckId}
      editingDeckNotes={editingDeckNotes}
      onUpdateNotes={onUpdateNotes}
      onUpdateCardZone={onUpdateCardZone}
      onLoadDeckToEdit={handleLoadDeckToEdit}
      onDeselectDeck={handleDeselectDeck}
      onAddToDeck={handleAddToDeck}
      onRemoveFromDeck={handleRemoveFromDeckWithToast}
      onToggleCommander={handleToggleCommander}
      activeFormat={activeFormat}
      showToast={showToast}
      onCardSizeChange={setCardSize}
      onSaveNotesDirectly={handleSaveDeckNotesDirectly}
      onApplySuggestedLands={handleApplySuggestedLands}
      onUpdateCard={onUpdateCard}
      onSaveTokens={handleSaveTokens}
      deckRelatedTokens={selectedDeck ? selectedDeck.relatedTokens : deckRelatedTokens}
      onOpenHistory={() => setIsHistoryOpen(true)}
      onToggleDeckList={() => setShowDeckList(!showDeckList)}
      isDeckListShown={showDeckList}
    />
  );

  return (
    <div className="workspace-container">
      <DeckManagerToolbar
        selectedDeck={selectedDeck}
        editingDeckId={editingDeckId}
        hasSavedDecks={savedDecks.length > 0}
        showImportExportDropdown={showImportExportDropdown}
        setShowImportExportDropdown={setShowImportExportDropdown}
        onFinishEditing={handleFinishEditing}
        onNewDeck={openNewDeckDialog}
        onOpenTextImport={openTextImport}
        onImportFile={handleImportDeck}
        onExportAll={exportAllDecks}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenSuggestions={editingDeckId && currentDeck.length > 0 ? () => setIsSuggestionsOpen(true) : undefined}
      />

      {/* Hidden, always-mounted twin of the toolbar's file input: the mobile
          page menu's "import deck" action clicks it programmatically. */}
      <input
        ref={menuImportFileInputRef}
        type="file"
        accept=".json,.dec,.txt,.deck"
        onChange={handleImportDeck}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      />

      <div className="workspace-body">
        {editingDeckId ? (
          // Arena-style editor: card search on the left, the deck on the right.
          <DeckEditWorkspace
            onDropCard={handleAddToDeck}
            search={
              <CardSearch
                onAddToDeck={handleAddToDeck}
                onAddTokenToDeck={handleAddTokenToDeck}
                activeFormat={activeFormat}
                enableAddDrag
                defaultCardSize="small"
              />
            }
            deck={deckPreviewElement}
          />
        ) : (
          <DeckManagerDeckListLayout
            showDeckList={showDeckList}
            displayDecks={displayDecks}
            savedDeckCount={savedDecks.length}
            selectedDeckId={selectedDeck?.id ?? null}
            editingDeckId={editingDeckId}
            onSelectDeck={handleSelectDeck}
            onEditDeck={handleEditDeck}
            onExportDeck={(deck) => setDeckToExport(deck)}
            onDuplicateDeck={handleDuplicateDeck}
            onNewFromDeck={handleNewDeckFromThis}
            onDeleteDeck={confirmDeleteDeck}
            onChangeCover={setDeckForCover}
            onCompareDeck={setDeckToCompare}
            onEditDeckTags={setDeckForTags}
            deckPreview={deckPreviewElement}
          />
        )}

        {/* Phones: the deck's two main actions stay in reach of the thumb instead of behind the
            page menu. The toolbars that carry them are hidden below `sm`. Above the layers the
            cards use inside themselves (up to z-30), which painted over the buttons. */}
        {selectedDeck && !editingDeckId ? (
          <div className="deck-phone-actions sm:hidden sticky bottom-0 z-40 flex gap-2 border-t border-line bg-surface-0 px-4 py-2">
            <button
              type="button"
              className="secondary-button flex-1 h-11"
              onClick={() => dispatchPendingAction('playtest-deck')}
              disabled={selectedDeck.cards.length === 0}
            >
              {t('playtest.playtest')}
            </button>
            {/* Edit leads: building a deck is done far more often than testing it. */}
            <button
              type="button"
              className="primary-button flex-1 h-11"
              onClick={() => dispatchPendingAction('edit-selected-deck')}
            >
              {t('common.edit')}
            </button>
          </div>
        ) : null}
      </div>

      {newDeckDraft ? (
        <DeckSaveDialog
          title={t('deck.newDeck')}
          confirmLabel={t('deck.createDeck')}
          deckName={newDeckDraft.name}
          deckFormat={newDeckDraft.format}
          onDeckNameChange={(name) => setNewDeckDraft((draft) => (draft ? { ...draft, name } : draft))}
          onDeckFormatChange={(format) => setNewDeckDraft((draft) => (draft ? { ...draft, format } : draft))}
          onSave={handleCreateDeck}
          onCancel={() => setNewDeckDraft(null)}
        />
      ) : null}

      <DeckManagerModals
        showToast={showToast}
        dialogState={dialogState}
        onCloseDialog={closeDialog}
        isHistoryOpen={isHistoryOpen}
        selectedDeck={selectedDeck}
        historyDeck={selectedDeck ?? (editingDeckId ? buildEditingDeckSnapshot(editingDeckFormat) : null)}
        onRestoreVersion={async (version) => {
          // Restoring replaces the working deck, so what it held goes into the history first.
          await snapshotDeck(version.deckId);
          handleEditDeck(version.deckId, version.name, version.format, version.cards, undefined, version.relatedTokens);
          showToast(t('deck.versionRestored'));
        }}
        onCloseHistory={() => setIsHistoryOpen(false)}
        isSuggestionsOpen={isSuggestionsOpen}
        currentDeck={currentDeck}
        activeFormat={activeFormat}
        onAddToDeck={handleAddToDeck}
        onCloseSuggestions={() => setIsSuggestionsOpen(false)}
        deckForCover={deckForCover}
        onSelectCover={async (cardId) => {
          if (!deckForCover) return;
          await setDeckCover(deckForCover.id, cardId);
          setDeckForCover(null);
          showToast(t('deck.coverUpdated'));
        }}
        onCloseCoverModal={() => setDeckForCover(null)}
        deckToExport={deckToExport}
        onExportJson={(deck) => {
          exportDeck(deck);
          setDeckToExport(null);
        }}
        onExportDec={(deck) => {
          exportDeckAsDec(deck);
          setDeckToExport(null);
        }}
        onCancelExport={() => setDeckToExport(null)}
        isTextImportOpen={isTextImportOpen}
        textImportInitial={textImportInitial}
        onCloseTextImport={() => setIsTextImportOpen(false)}
        onImportText={importTextDeck}
        isTextImporting={isTextImporting}
        textImportErrorMsg={textImportErrorMsg}
        isProgressModalOpen={isProgressModalOpen}
        textImportProgress={textImportProgress}
        textMissingCards={textMissingCards}
        onCloseProgressModal={() => setIsProgressModalOpen(false)}
        onFinishTextImport={finishTextImport}
        isFileImportModalOpen={isFileImportModalOpen}
        fileImportProgress={fileImportProgress}
        fileMissingCards={fileMissingCards}
        fileImportError={fileImportError}
        onCloseFileImportModal={closeFileImportModal}
      />
      <DeckCompareModal baseDeck={deckToCompare} decks={savedDecks} onClose={() => setDeckToCompare(null)} />
      <DeckTagsDialog
        deck={deckForTags}
        suggestions={tagsInUse(savedDecks)}
        onSave={async (deck, tags) => {
          await setDeckTags(deck.id, tags);
          setDeckForTags(null);
        }}
        onClose={() => setDeckForTags(null)}
      />
    </div>
  );
}

export default DeckManager;

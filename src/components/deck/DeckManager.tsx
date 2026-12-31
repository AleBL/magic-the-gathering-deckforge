import { useState, useCallback, useRef, useEffect, useMemo, ChangeEvent } from 'react';
import { tagsInUse } from '../../utils/deckTags';
import DeckTagsDialog from './DeckTagsDialog';
import DeckCompareModal from './DeckCompareModal';
import { SAMPLE_DECK_TEXT } from '../../constants/sampleDeck';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { validateDeck } from '../../utils/deckValidator';
import { growCover, shelveCover } from '../../utils/travel';
import { formatLabelKey } from '../../utils/formatLabel';
import { Card } from '../../types/Card';
import { deckEntryId } from '../../utils/deckEntry';
import { Deck, DeckFormat, DeckRelatedToken, DeckVersion } from '../../types/Deck';
import { DeckFormatType } from '../../types/enums';
import { ShowToastFn } from '../../types/Toast';
import DeckPreview from './DeckPreview';
import DeckEditWorkspace from './DeckEditWorkspace';
import CardSearch from '../card/CardSearch';
import { useDeckStore, type EditableDeck } from '../../store/useDeckStore';
import { useDeckActions } from '../../hooks/useDeckActions';
import useDeckManager from '../../hooks/useDeckManager';
import useDialog from '../../hooks/useDialog';
import { DeckManagerDeckListLayout } from '../deck/DeckManagerDeckListLayout';
import { useDeckTextImport } from '../../hooks/useDeckTextImport';
import { useCardSizePreference } from '../../hooks/useCardSizePreference';
import { useDeckRoute } from '../../hooks/useDeckRoute';
import { useSelectedDeckSync } from '../../hooks/useSelectedDeckSync';
import { usePendingAction } from '../../hooks/usePendingAction';
import { flushDeckWrite, snapshotDeck } from '../../store/deckAutosave';
import { basicLandCards } from '../../utils/basicLands';
import { newId } from '../../utils/id';
import DeckCoverModal from './DeckCoverModal';
import { DeckExportDialog } from './DeckExportDialog';
import DeckImportProgressModal from './DeckImportProgressModal';
import DeckSaveDialog from './DeckSaveDialog';
import DeckSuggestionsModal from './DeckSuggestionsModal';
import DeckTextImportModal from './DeckTextImportModal';
import DeckVersionHistoryModal from './DeckVersionHistoryModal';
import CustomDialog from '../ui/CustomDialog';
import { DeckOpeningPage } from './DeckOpeningPage';
import { DeckPhoneActions } from './DeckPhoneActions';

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
  const { t } = useTranslation();
  const [cardSize, setCardSize] = useCardSizePreference();
  const [showDeckList, setShowDeckList] = useState(true);
  // Below lg the saved-decks list is collapsed by default so the main deck
  // area gets the whole viewport; the toggle (or the navbar page menu) opens it.
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);

  const currentDeck = useDeckStore((state) => state.currentDeck);
  const deckRelatedTokens = useDeckStore((state) => state.currentDeckRelatedTokens);
  const {
    deckId: editingDeckId,
    deckName: editingDeckName,
    deckFormat: editingDeckFormat,
    deckNotes: editingDeckNotes
  } = useDeckStore((state) => state.editingDeck);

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

  const { dialogState, showConfirm, closeDialog } = useDialog();

  const {
    savedDecks,
    selectedDeck,
    setSelectedDeck,
    importProgress: fileImportProgress,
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
    setDeckNotes,
    restoreDeck,
    fileMissingCards,
    fileImportError,
    isFileImportModalOpen,
    closeFileImportModal
  } = useDeckManager(editingDeckId, onCancelEdit);

  const pendingSharedDeck = useDeckStore((state) => state.pendingSharedDeck);
  const setPendingSharedDeck = useDeckStore((state) => state.setPendingSharedDeck);

  const [deckToExport, setDeckToExport] = useState<Deck | null>(null);
  const [deckForCover, setDeckForCover] = useState<Deck | null>(null);
  const [deckToCompare, setDeckToCompare] = useState<Deck | null>(null);
  const [deckForTags, setDeckForTags] = useState<Deck | null>(null);

  // Always-mounted file input for the mobile page menu's "import deck" item:
  // the toolbar's own input lives inside a dropdown that is hidden below `sm`.
  const menuImportFileInputRef = useRef<HTMLInputElement>(null);

  const editedDeck = savedDecks.find((deck) => deck.id === editingDeckId);
  const forgetEditedDeck = useSelectedDeckSync({ selectedDeck, setSelectedDeck, savedDecks, editingDeckId });

  // Import a deck handed over from a `?deck=` share link (see App). Consume the
  // payload exactly once so re-renders don't re-trigger the network import.
  useEffect(() => {
    if (!pendingSharedDeck) return;
    setPendingSharedDeck(null);
    importSharedDeckString(pendingSharedDeck);
  }, [pendingSharedDeck, setPendingSharedDeck, importSharedDeckString]);

  const openDeck = useMemo(
    (): EditableDeck => ({
      id: editingDeckId ?? '',
      name: editingDeckName,
      format: editingDeckFormat,
      cards: currentDeck,
      notes: editingDeckNotes,
      relatedTokens: deckRelatedTokens
    }),
    [editingDeckId, editingDeckName, editingDeckFormat, currentDeck, editingDeckNotes, deckRelatedTokens]
  );

  /** The in-editor deck as a `Deck` — it has no saved counterpart until saved. */
  const buildEditingDeckSnapshot = useCallback(
    (): Deck => ({
      ...openDeck,
      name: openDeck.name || t('deck.unnamedDeck'),
      createdAt: new Date().toISOString()
    }),
    [openDeck, t]
  );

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
  } = useDeckTextImport(openDeck, onLoadDeckToEdit, showToast, setIsTextImportOpen);

  const handleApplySuggestedLands = (landCounts: Record<string, number>) => {
    onLoadDeckToEdit({ ...openDeck, cards: [...currentDeck, ...basicLandCards(landCounts)] });
    showToast(t('deck.deckSaved'));
  };

  const openTextImport = (initialText = '') => {
    setTextErrorMsg(null);
    setTextImportInitial(initialText);
    setIsTextImportOpen(true);
  };
  // First run: the same import, already filled with a small real list to explore the app with.
  const openSampleImport = () => openTextImport(SAMPLE_DECK_TEXT);

  const confirmDeleteDeck = (deck: Deck) => {
    showConfirm(
      t('deck.confirmDelete'),
      t('deck.confirmDelete').replace('?', ` "${deck.name}"?`),
      async () => {
        const deletedDeck = await deleteDeck(deck.id);
        if (deletedDeck) {
          showToast(`${deletedDeck.name} ${t('deck.deleted')}`, undefined, {
            label: t('common.undo'),
            onClick: () => restoreDeck(deletedDeck)
          });
        }
      },
      'danger',
      t('deck.deleteDeckAction')
    );
  };

  const handleSaveDeckNotesDirectly = (deckId: string, notes: string) => {
    setSelectedDeck((shown: Deck | null) => (shown?.id === deckId ? { ...shown, notes } : shown));
    void setDeckNotes(deckId, notes);
  };

  const handleImportDeck = async (event: ChangeEvent<HTMLInputElement>) => {
    const { target } = event;
    const file = target.files?.[0];
    if (!file) return;

    await importDeckFile(file);
    target.value = '';
  };

  const handleEditDeck = useCallback(
    (deck: EditableDeck) => {
      setSelectedDeck(null);
      onLoadDeckToEdit(deck);
    },
    [setSelectedDeck, onLoadDeckToEdit]
  );

  const handleDeselectDeck = useCallback(() => {
    const close = () => {
      setSelectedDeck(null);
      setShowDeckList(true);
    };
    if (selectedDeck) shelveCover(selectedDeck.id, close);
    else close();
  }, [selectedDeck, setSelectedDeck, setShowDeckList]);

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
      handleEditDeck({
        ...deck,
        id: '',
        name: `${deck.name} (${t('common.copy')})`,
        cards: deck.cards.map((card) => ({ ...card }))
      });
      showToast(t('deck.newDeckFromCopy'));
    },
    [handleEditDeck, showToast, t]
  );

  // Done: every change is already saved, so leaving the editor just shows the deck again.
  // Done closes the editor on a verdict, so finishing a deck says where it stands.
  const handleFinishEditing = useCallback(() => {
    if (!editingDeckId) return;
    const stored = savedDecks.find((deck: Deck) => deck.id === editingDeckId);
    const snapshot = buildEditingDeckSnapshot();
    setSelectedDeck({ ...stored, ...snapshot, createdAt: stored?.createdAt ?? new Date().toISOString() });
    onCancelEdit();
    showToast(finishedDeckMessage(t, snapshot), 'success');
  }, [editingDeckId, savedDecks, setSelectedDeck, buildEditingDeckSnapshot, onCancelEdit, showToast, t]);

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
    await handleDuplicateDeck({ ...stored, ...buildEditingDeckSnapshot() });
  }, [editingDeckId, savedDecks, handleDuplicateDeck, buildEditingDeckSnapshot]);

  const openNewDeckDialog = useCallback(() => setNewDeckDraft({ name: '', format: DeckFormatType.FREEFORM }), []);

  // Opening the new deck in the editor is what creates it: autosave writes it (empty, named, in
  // its format) and legality applies from the first card.
  const handleCreateDeck = useCallback(() => {
    if (!newDeckDraft) return;
    handleEditDeck({
      id: newId(),
      name: newDeckDraft.name.trim() || t('deck.unnamedDeck'),
      format: newDeckDraft.format,
      cards: []
    });
    setNewDeckDraft(null);
  }, [newDeckDraft, handleEditDeck, t]);

  // Opening a deck, or going back to the contents, starts the page at its top. Below lg the page is
  // the whole window; from lg up it is the book's right page, which scrolls beside the contents.
  const handleSelectDeck = useCallback(
    (deck: Deck | null) => {
      const show = () => {
        setSelectedDeck(deck);
        if (window.matchMedia('(max-width: 1023px)').matches) {
          document.querySelector('.workspace-body')?.scrollTo({ top: 0 });
          window.scrollTo({ top: 0 });
        } else document.querySelector('.book-spread > :last-child')?.scrollTo({ top: 0 });
      };
      if (deck) growCover(deck.id, show);
      else show();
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
    if (!deck || deck.id === editingDeckId) return;
    if (editingDeckId) {
      forgetEditedDeck();
      onCancelEdit();
    }
    handleSelectDeck(deck);
  }, [
    pendingOpenDeckId,
    savedDecks,
    setPendingOpenDeckId,
    handleSelectDeck,
    editingDeckId,
    forgetEditedDeck,
    onCancelEdit
  ]);

  useDeckRoute({
    editingDeckId,
    selectedDeckId: selectedDeck?.id ?? null,
    onFinishEditing: handleFinishEditing,
    onShowList: () => {
      forgetEditedDeck();
      handleSelectDeck(null);
    }
  });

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
        setDeckToExport({ ...editedDeck, ...buildEditingDeckSnapshot() });
      }
    },
    'export-all-decks': exportAllDecks,
    'open-suggestions': () => {
      if (editingDeckId && currentDeck.length > 0) setIsSuggestionsOpen(true);
    },
    'import-deck-text': () => openTextImport(),
    'import-sample-deck': openSampleImport,
    'import-deck-file': () => menuImportFileInputRef.current?.click(),
    'edit-selected-deck': () => {
      if (selectedDeck) handleEditDeck(selectedDeck);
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
      else if (editedDeck) setDeckForCover({ ...editedDeck, cards: currentDeck });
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
      onToggleCommander(deckEntryId(card));
    },
    [onToggleCommander]
  );

  // The deck whose history opens: the one being viewed, or the one being edited.
  const historyDeck = selectedDeck ?? (editingDeckId ? buildEditingDeckSnapshot() : null);
  const handleRestoreVersion = async ({ deckId, ...version }: DeckVersion) => {
    // Restoring replaces the working deck, so what it held goes into the history first.
    await snapshotDeck(deckId);
    // A version holds no notes: the deck keeps the ones it has.
    handleEditDeck({ ...version, id: deckId, notes: selectedDeck ? selectedDeck.notes : editingDeckNotes });
    showToast(t('deck.versionRestored'));
  };

  // Shared between the standalone preview column and the two-pane editor's right side.
  // With no deck open, the right page offers the recent decks and the ways to start one.
  const showOpeningPage = !selectedDeck && !editingDeckId && currentDeck.length === 0;
  const deckPreviewElement = showOpeningPage ? (
    <DeckOpeningPage
      decks={savedDecks}
      onSelectDeck={handleSelectDeck}
      onNewDeck={openNewDeckDialog}
      onImport={() => openTextImport()}
      onSample={openSampleImport}
    />
  ) : (
    <DeckPreview
      selectedDeck={selectedDeck}
      currentDeck={currentDeck}
      cardSize={cardSize}
      editingDeckId={editingDeckId}
      editingDeckNotes={editingDeckNotes}
      editingCover={editedDeck}
      onUpdateNotes={onUpdateNotes}
      onUpdateCardZone={onUpdateCardZone}
      onDeselectDeck={handleDeselectDeck}
      onAddToDeck={handleAddToDeck}
      onRemoveFromDeck={handleRemoveFromDeckWithToast}
      onToggleCommander={handleToggleCommander}
      activeFormat={editingDeckFormat}
      onCardSizeChange={setCardSize}
      onSaveNotesDirectly={handleSaveDeckNotesDirectly}
      onApplySuggestedLands={handleApplySuggestedLands}
      onUpdateCard={onUpdateCard}
      onSaveTokens={handleSaveTokens}
      deckRelatedTokens={selectedDeck ? selectedDeck.relatedTokens : deckRelatedTokens}
      isDeckListShown={showDeckList}
    />
  );

  return (
    <div className="workspace-container">
      {/* No visible title: the current tab already names the section. */}
      <h2 className="sr-only">{t('deck.deckManager')}</h2>

      {/* Always mounted: the "import deck" actions click it programmatically. */}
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
            hasCards={currentDeck.length > 0}
            search={
              <CardSearch
                onAddToDeck={handleAddToDeck}
                onAddTokenToDeck={handleAddTokenToDeck}
                activeFormat={editingDeckFormat}
                enableAddDrag
                defaultCardSize="small"
              />
            }
            deck={deckPreviewElement}
          />
        ) : (
          <DeckManagerDeckListLayout
            showDeckList={showDeckList}
            decks={savedDecks}
            selectedDeckId={selectedDeck?.id ?? null}
            onSelectDeck={handleSelectDeck}
            onEditDeck={handleEditDeck}
            onExportDeck={setDeckToExport}
            onDuplicateDeck={handleDuplicateDeck}
            onNewFromDeck={handleNewDeckFromThis}
            onDeleteDeck={confirmDeleteDeck}
            onChangeCover={setDeckForCover}
            onCompareDeck={setDeckToCompare}
            onEditDeckTags={setDeckForTags}
            deckPreview={deckPreviewElement}
          />
        )}

        {selectedDeck && !editingDeckId ? <DeckPhoneActions isEmpty={selectedDeck.cards.length === 0} /> : null}
      </div>

      {newDeckDraft ? (
        <DeckSaveDialog
          title={t('deck.newDeck')}
          confirmLabel={t('deck.createDeck')}
          deckName={newDeckDraft.name}
          deckFormat={newDeckDraft.format}
          onDeckNameChange={(name) => setNewDeckDraft({ ...newDeckDraft, name })}
          onDeckFormatChange={(format) => setNewDeckDraft({ ...newDeckDraft, format })}
          onSave={handleCreateDeck}
          onCancel={() => setNewDeckDraft(null)}
        />
      ) : null}

      <CustomDialog {...dialogState} onCancel={closeDialog} />

      {isHistoryOpen && historyDeck ? (
        <DeckVersionHistoryModal
          deck={historyDeck}
          onRestore={(version) => {
            void handleRestoreVersion(version);
            setIsHistoryOpen(false);
          }}
          onClose={() => setIsHistoryOpen(false)}
        />
      ) : null}

      {isSuggestionsOpen ? (
        <DeckSuggestionsModal
          cards={selectedDeck ? selectedDeck.cards : currentDeck}
          format={selectedDeck ? selectedDeck.format : editingDeckFormat}
          onAddToDeck={handleAddToDeck}
          onClose={() => setIsSuggestionsOpen(false)}
        />
      ) : null}

      {deckForCover ? (
        <DeckCoverModal
          deck={deckForCover}
          onSelect={async (cardId, focus) => {
            await setDeckCover(deckForCover.id, cardId, focus);
            setDeckForCover(null);
            showToast(t('deck.coverUpdated'));
          }}
          onClose={() => setDeckForCover(null)}
        />
      ) : null}

      {deckToExport ? (
        <DeckExportDialog
          deck={deckToExport}
          onExportJson={(deck) => {
            exportDeck(deck);
            setDeckToExport(null);
          }}
          onExportDec={(deck) => {
            exportDeckAsDec(deck);
            setDeckToExport(null);
          }}
          onCancel={() => setDeckToExport(null)}
          showToast={showToast}
        />
      ) : null}

      <DeckTextImportModal
        isOpen={isTextImportOpen}
        initialText={textImportInitial}
        onClose={() => setIsTextImportOpen(false)}
        onImport={importTextDeck}
        isImporting={isTextImporting}
        errorMsg={textImportErrorMsg}
      />
      <DeckImportProgressModal
        isOpen={isProgressModalOpen}
        progress={textImportProgress}
        missingCards={textMissingCards}
        errorMsg={textImportErrorMsg}
        onClose={() => setIsProgressModalOpen(false)}
        onFinish={finishTextImport}
      />
      <DeckImportProgressModal
        isOpen={isFileImportModalOpen}
        progress={fileImportProgress}
        missingCards={fileMissingCards}
        errorMsg={fileImportError}
        onClose={closeFileImportModal}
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

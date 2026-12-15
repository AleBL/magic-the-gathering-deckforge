import { Dispatch, SetStateAction, useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card } from '../types/Card';
import { Deck, DeckFormat } from '../types/Deck';
import { DeckFormatType } from '../types/enums';
import { db } from '../db/database';
import { useDeckExport } from './deck/useDeckExport';
import { useDeckFileImport } from './deck/useDeckFileImport';
import { useDeckRecords } from './deck/useDeckRecords';
import { useDeckSaving } from './deck/useDeckSaving';
import { useDeckValidation } from './deck/useDeckValidation';

/**
 * The deck open on "My decks" outlives the tab. DeckManager unmounts while another tab shows and
 * its state went with it, so coming back from a search read "No deck open". Only the id is kept:
 * the deck itself is read back from the saved decks once they have loaded.
 */
let rememberedDeckId: string | null = null;

export default function useDeckManager(
  currentDeck: Card[],
  editingDeckId: string | null,
  editingDeckFormat: DeckFormat,
  onCancelEdit: () => void
) {
  const liveDecks = useLiveQuery(() => db.decks.toArray());
  const savedDecks = useMemo(() => liveDecks ?? [], [liveDecks]);
  const [selectedDeck, setSelectedDeckState] = useState<Deck | null>(null);
  const setSelectedDeck = useCallback<Dispatch<SetStateAction<Deck | null>>>((next) => {
    setSelectedDeckState((previous) => {
      const value = typeof next === 'function' ? next(previous) : next;
      rememberedDeckId = value?.id ?? null;
      return value;
    });
  }, []);

  useEffect(() => {
    if (selectedDeck || !rememberedDeckId) return;
    const remembered = savedDecks.find((deck) => deck.id === rememberedDeckId);
    if (remembered) setSelectedDeckState(remembered);
  }, [savedDecks, selectedDeck]);

  // Autosave gives every non-empty working deck an id, so the fallback format only applies
  // to an empty workspace.
  const deckValidation = useDeckValidation(currentDeck, editingDeckId, editingDeckFormat, DeckFormatType.FREEFORM);

  const saving = useDeckSaving();

  const records = useDeckRecords({
    onDeckDeleted: (deckId) => {
      if (selectedDeck?.id === deckId) {
        setSelectedDeck(null);
      }
      if (editingDeckId === deckId) {
        onCancelEdit();
      }
    }
  });

  const deckExport = useDeckExport(savedDecks);
  const fileImport = useDeckFileImport();

  return {
    savedDecks,
    selectedDeck,
    setSelectedDeck,
    deckValidation,
    importProgress: fileImport.importProgress,
    saveEditedDeck: saving.saveEditedDeck,
    deleteDeck: records.deleteDeck,
    exportDeck: deckExport.exportDeck,
    exportDeckAsDec: deckExport.exportDeckAsDec,
    exportAllDecks: deckExport.exportAllDecks,
    importDeckFile: fileImport.importDeckFile,
    importSharedDeckString: fileImport.importSharedDeckString,
    duplicateDeck: records.duplicateDeck,
    saveTokensToDeck: records.saveTokensToDeck,
    setDeckCover: records.setDeckCover,
    setDeckTags: records.setDeckTags,
    restoreDeck: records.restoreDeck,
    fileMissingCards: fileImport.fileMissingCards,
    fileImportError: fileImport.fileImportError,
    isFileImportModalOpen: fileImport.isFileImportModalOpen,
    closeFileImportModal: fileImport.closeFileImportModal
  };
}

import { Dispatch, SetStateAction, useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Deck } from '../types/Deck';
import { db } from '../db/database';
import { useDeckExport } from './deck/useDeckExport';
import { useDeckFileImport } from './deck/useDeckFileImport';
import { useDeckRecords } from './deck/useDeckRecords';

/**
 * The deck open on "My decks" outlives the tab. DeckManager unmounts while another tab shows and
 * its state went with it, so coming back from a search read "No deck open". Only the id is kept:
 * the deck itself is read back from the saved decks once they have loaded.
 */
let rememberedDeckId: string | null = null;

export default function useDeckManager(editingDeckId: string | null, onCancelEdit: () => void) {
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

  const records = useDeckRecords({
    onDeckDeleted: (deckId) => {
      if (selectedDeck?.id === deckId) setSelectedDeck(null);
      if (editingDeckId === deckId) onCancelEdit();
    }
  });

  return {
    savedDecks,
    selectedDeck,
    setSelectedDeck,
    ...records,
    ...useDeckExport(savedDecks),
    ...useDeckFileImport()
  };
}

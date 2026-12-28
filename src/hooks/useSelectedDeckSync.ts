import { Dispatch, SetStateAction, useCallback, useEffect, useRef } from 'react';
import { Deck } from '../types/Deck';
import { useDeckStore } from '../store/useDeckStore';

interface UseSelectedDeckSyncParams {
  /** The saved deck currently open for viewing, or null while browsing/editing. */
  selectedDeck: Deck | null;
  setSelectedDeck: Dispatch<SetStateAction<Deck | null>>;
  savedDecks: Deck[];
  editingDeckId: string | null;
}

/**
 * Owns the selected saved deck: restores it when an edit session ends, and mirrors it into
 * the store for the navbar's page menu, which renders outside this subtree. Returns a way to end an
 * edit session without that: for when another deck, or the list, is what opens next.
 */
export function useSelectedDeckSync({
  selectedDeck,
  setSelectedDeck,
  savedDecks,
  editingDeckId
}: UseSelectedDeckSyncParams): () => void {
  const setSelectedDeckSummary = useDeckStore((state) => state.setSelectedDeckSummary);
  const setSavedDeckCount = useDeckStore((state) => state.setSavedDeckCount);

  const lastEditingIdRef = useRef<string | null>(null);

  // Cleared on unmount, or the page menu would offer actions on a deck no longer shown.
  useEffect(() => {
    setSelectedDeckSummary(
      selectedDeck ? { id: selectedDeck.id, name: selectedDeck.name, cardCount: selectedDeck.cards.length } : null
    );
    return () => setSelectedDeckSummary(null);
  }, [selectedDeck, setSelectedDeckSummary]);

  useEffect(() => {
    setSavedDeckCount(savedDecks.length);
  }, [savedDecks.length, setSavedDeckCount]);

  // The open deck is a copy: a cover chosen while it is open is written to the saved one only.
  const saved = selectedDeck && savedDecks.find((deck) => deck.id === selectedDeck.id);
  const isCoverStale =
    !!saved && (saved.coverCardId !== selectedDeck.coverCardId || saved.coverFocus !== selectedDeck.coverFocus);
  const savedCoverId = saved?.coverCardId;
  const savedCoverFocus = saved?.coverFocus;
  useEffect(() => {
    if (!isCoverStale) return;
    setSelectedDeck((shown) => shown && { ...shown, coverCardId: savedCoverId, coverFocus: savedCoverFocus });
  }, [isCoverStale, savedCoverId, savedCoverFocus, setSelectedDeck]);

  // The ref is needed because `editingDeckId` is already cleared by the time editing stops.
  useEffect(() => {
    if (editingDeckId) {
      lastEditingIdRef.current = editingDeckId;
      return;
    }
    if (!lastEditingIdRef.current) return;

    const deckToSelect = savedDecks.find((deck) => deck.id === lastEditingIdRef.current);
    if (deckToSelect && (!selectedDeck || selectedDeck.id !== deckToSelect.id)) {
      setSelectedDeck(deckToSelect);
    }
    lastEditingIdRef.current = null;
  }, [editingDeckId, savedDecks, selectedDeck, setSelectedDeck]);

  return useCallback(() => {
    lastEditingIdRef.current = null;
  }, []);
}

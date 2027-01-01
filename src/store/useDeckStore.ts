import { liveQuery, Subscription } from 'dexie';
import { useMemo } from 'react';
import { create } from 'zustand';
import { db } from '../db/database';
import { Card } from '../types/Card';
import { Deck, DeckFormat, DeckRelatedToken } from '../types/Deck';
import { DeckFormatType, DeckZone } from '../types/enums';
import { deckEntryId, isSameRow, newDeckEntryId, withDeckEntryIds } from '../utils/deckEntry';
import { newId } from '../utils/id';
import { logger } from '../utils/logger';
import { isTokenCard } from '../utils/tokenCards';
import i18n from '../plugins/i18n';
import { flushDraft, readDraft, StoredDraft, writeDraft } from './draftStorage';
import { localizedCardName } from '../utils/cardFaces';
import {
  baseRevision,
  flushDeckWrite,
  hasUnsavedChanges,
  scheduleDeckWrite,
  setBaseRevision,
  snapshotDeck,
  useAutosaveStatus,
  WorkingDeck
} from './deckAutosave';

/** What the editor opens. A deck with a blank id is a new one, given its id once it holds a card. */
export type EditableDeck = Pick<Deck, 'id' | 'name' | 'format' | 'cards' | 'notes' | 'relatedTokens'>;

interface EditingDeckState {
  deckId: string | null;
  deckName: string;
  deckFormat: DeckFormat;
  deckNotes?: string;
}

interface DeckStoreState {
  currentDeck: Card[];
  currentDeckRelatedTokens: DeckRelatedToken[];
  editingDeck: EditingDeckState;

  setCurrentDeckRelatedTokens: (
    tokens: DeckRelatedToken[] | ((prev: DeckRelatedToken[]) => DeckRelatedToken[])
  ) => void;

  addCard: (card: Card) => void;
  removeCard: (card: Card) => Card | null;
  updateCard: (updatedCard: Card) => void;
  /** Moves every copy in the entry's row, and leaves the printing's copies in other zones. */
  updateCardZone: (entryId: string, zone: DeckZone) => void;
  toggleCommander: (entryId: string) => void;
  updateNotes: (notes: string) => void;
  updateDeckName: (name: string) => void;
  updateDeckFormat: (format: DeckFormat) => void;
  cancelEdit: () => void;
  loadDeckToEdit: (deck: EditableDeck) => void;

  pendingAction: PendingAction | null;
  setPendingAction: (action: PendingAction | null) => void;

  /** Read-only snapshot published by DeckManager, so detached UI can offer the right actions. */
  selectedDeckSummary: SelectedDeckSummary | null;
  setSelectedDeckSummary: (summary: SelectedDeckSummary | null) => void;

  /** Saved-decks count, published by DeckManager for the mobile page menu. */
  savedDeckCount: number;
  setSavedDeckCount: (count: number) => void;

  /**
   * Encoded deck lifted from a `?deck=` share link on startup: App parks it here, and
   * DeckManager consumes it once mounted and clears it.
   */
  pendingSharedDeck: string | null;
  setPendingSharedDeck: (encoded: string | null) => void;

  /**
   * A saved deck the command palette asked to open, and a card search it asked to run. The
   * deck and search tabs mount only while shown, so the palette parks the request here and
   * the tab consumes it once mounted, the same hand-off as `pendingSharedDeck`.
   */
  pendingOpenDeckId: string | null;
  /** A search another tab asked for (a set's missing cards), run when the search tab opens. */
  pendingSearch: { query: string; missingOnly: boolean } | null;
  setPendingSearch: (search: { query: string; missingOnly: boolean } | null) => void;
  setPendingOpenDeckId: (deckId: string | null) => void;
  pendingSearchQuery: string | null;
  setPendingSearchQuery: (query: string | null) => void;
}

export interface SelectedDeckSummary {
  id: string;
  name: string;
  cardCount: number;
}

/**
 * Cross-component command channel: shortcuts, the command palette and the page menu set one
 * of these and the owning component's effect runs it. A union, not a string, so a typo fails
 * to compile instead of silently no-opping.
 */
export type PendingAction =
  | 'open-page-menu'
  | 'focus-search'
  | 'open-search-filters'
  | 'save-deck'
  | 'save-deck-as-new'
  | 'finish-editing'
  | 'new-deck'
  | 'playtest-deck'
  | 'print-proxies'
  | 'export-deck'
  | 'export-all-decks'
  | 'import-deck-text'
  | 'import-sample-deck'
  | 'import-deck-file'
  | 'edit-selected-deck'
  | 'show-saved-decks'
  | 'open-history'
  | 'open-suggestions'
  | 'toggle-deck-list'
  | 'show-collection-owned'
  | 'show-collection-wishlist'
  | 'duplicate-selected-deck'
  | 'new-from-selected-deck'
  | 'cover-selected-deck'
  | 'tag-selected-deck'
  | 'compare-selected-deck'
  | 'delete-selected-deck';

const INITIAL_EDITING_STATE: EditingDeckState = {
  deckId: null,
  deckName: '',
  deckFormat: DeckFormatType.FREEFORM,
  deckNotes: ''
};

const initialSession = readDraft();

/**
 * The session reopens the deck that was open. A draft stored before autosave has cards but no
 * deck: it becomes a new deck, named on its first write (i18n may not be ready this early).
 */
const initialEditingDeck = (session: StoredDraft): EditingDeckState => {
  if (session.deck) {
    const { id, name, format, notes } = session.deck;
    return { deckId: id, deckName: name, deckFormat: format, deckNotes: notes ?? '' };
  }
  if (session.cards.length > 0) return { ...INITIAL_EDITING_STATE, deckId: newId() };
  return INITIAL_EDITING_STATE;
};

export const useDeckStore = create<DeckStoreState>((set) => ({
  currentDeck: withDeckEntryIds(initialSession.cards),
  currentDeckRelatedTokens: initialSession.relatedTokens,
  editingDeck: initialEditingDeck(initialSession),
  pendingAction: null,
  selectedDeckSummary: null,
  savedDeckCount: 0,
  pendingSharedDeck: null,

  setPendingAction: (action) => set({ pendingAction: action }),

  setPendingSharedDeck: (encoded) => set({ pendingSharedDeck: encoded }),

  pendingOpenDeckId: null,
  pendingSearch: null,
  setPendingSearch: (search) => set({ pendingSearch: search }),
  setPendingOpenDeckId: (deckId) => set({ pendingOpenDeckId: deckId }),
  pendingSearchQuery: null,
  setPendingSearchQuery: (query) => set({ pendingSearchQuery: query }),

  setSelectedDeckSummary: (summary) => set({ selectedDeckSummary: summary }),

  setSavedDeckCount: (count) => set({ savedDeckCount: count }),

  setCurrentDeckRelatedTokens: (tokens) =>
    set((state) => ({
      currentDeckRelatedTokens: typeof tokens === 'function' ? tokens(state.currentDeckRelatedTokens) : tokens
    })),

  // Always a fresh entry id, even when the card came from another entry in this deck
  // ("add another copy" hands back the card it was called with).
  addCard: (card) =>
    set((state) => ({ currentDeck: [...state.currentDeck, { ...card, instanceId: newDeckEntryId() }] })),

  removeCard: (cardToRemove) => {
    let removedCard: Card | null = null;
    set((state) => {
      const index = state.currentDeck.findIndex((card) => isSameRow(card, cardToRemove));
      if (index > -1) {
        const newDeck = [...state.currentDeck];
        removedCard = newDeck.splice(index, 1)[0];
        const remains = newDeck.some((card) => card.name === removedCard!.name);

        let newTokens = state.currentDeckRelatedTokens;
        if (!remains) {
          const cardName = removedCard!.name;
          const printedName = localizedCardName(removedCard!);
          newTokens = state.currentDeckRelatedTokens.filter(
            (token) => token.generatorCardName !== cardName && token.generatorCardName !== printedName
          );
        }
        return { currentDeck: newDeck, currentDeckRelatedTokens: newTokens };
      }
      return state;
    });
    return removedCard;
  },

  // Keyed on the entry, not the printing: every copy of an edition shares `id`, so this
  // used to rewrite all four copies when one had its art changed.
  updateCard: (updatedCard) =>
    set((state) => {
      const target = deckEntryId(updatedCard);
      return { currentDeck: state.currentDeck.map((card) => (deckEntryId(card) === target ? updatedCard : card)) };
    }),

  updateCardZone: (entryId, zone) =>
    set((state) => {
      const moved = state.currentDeck.find((card) => deckEntryId(card) === entryId);
      if (!moved) return state;
      return { currentDeck: state.currentDeck.map((card) => (isSameRow(card, moved) ? { ...card, zone } : card)) };
    }),

  toggleCommander: (entryId) =>
    set((state) => {
      const index = state.currentDeck.findIndex((card) => deckEntryId(card) === entryId);
      if (index === -1) return state;

      if (state.currentDeck[index].isCommander) {
        return {
          currentDeck: state.currentDeck.map((card, idx) => (idx === index ? { ...card, isCommander: false } : card))
        };
      }

      // Two commanders are legal (partners), so promoting a third demotes every earlier one
      // except the most recently marked, rather than refusing the click with no explanation.
      const commanders = state.currentDeck.filter((card) => card.isCommander);
      const keptCommander = commanders.length >= 2 ? commanders[commanders.length - 1] : null;

      return {
        currentDeck: state.currentDeck.map((card, idx) => {
          if (idx === index) return { ...card, isCommander: true };
          return keptCommander ? { ...card, isCommander: card === keptCommander } : card;
        })
      };
    }),

  updateNotes: (notes) => set((state) => ({ editingDeck: { ...state.editingDeck, deckNotes: notes } })),
  updateDeckName: (name) => set((state) => ({ editingDeck: { ...state.editingDeck, deckName: name } })),
  updateDeckFormat: (format) => set((state) => ({ editingDeck: { ...state.editingDeck, deckFormat: format } })),

  cancelEdit: () =>
    set({
      editingDeck: INITIAL_EDITING_STATE,
      currentDeck: [],
      currentDeckRelatedTokens: []
    }),

  loadDeckToEdit: ({ id, name, format, cards, notes, relatedTokens }) =>
    set({
      editingDeck: {
        deckId: id,
        deckName: name,
        deckFormat: format || DeckFormatType.FREEFORM,
        deckNotes: notes || ''
      },
      currentDeck: withDeckEntryIds(cards),
      // Decks saved before the token lookup checked `component` hold meld halves and combo
      // pieces as tokens. They drop out here, and autosave writes the cleaned list back.
      currentDeckRelatedTokens: (relatedTokens || []).filter((token) => isTokenCard(token.tokenCard))
    })
}));

/** The deck in the editor, whole: replacing part of it spreads this, so nothing is left behind. */
export function useOpenDeck(): EditableDeck {
  const { deckId, deckName, deckFormat, deckNotes } = useDeckStore((state) => state.editingDeck);
  const cards = useDeckStore((state) => state.currentDeck);
  const relatedTokens = useDeckStore((state) => state.currentDeckRelatedTokens);
  return useMemo(
    () => ({ id: deckId ?? '', name: deckName, format: deckFormat, cards, notes: deckNotes, relatedTokens }),
    [deckId, deckName, deckFormat, cards, deckNotes, relatedTokens]
  );
}

/** The editing session as stored in localStorage (see draftStorage). */
const sessionOf = (state: DeckStoreState): StoredDraft => {
  const { deckId, deckName, deckFormat, deckNotes } = state.editingDeck;
  return {
    cards: state.currentDeck,
    relatedTokens: state.currentDeckRelatedTokens,
    ...(deckId
      ? {
          deck: {
            id: deckId,
            name: deckName,
            format: deckFormat,
            notes: deckNotes,
            revision: baseRevision(deckId),
            saved: !hasUnsavedChanges()
          }
        }
      : {})
  };
};

const workingDeckOf = (state: DeckStoreState, deckId: string): WorkingDeck => ({
  id: deckId,
  name: state.editingDeck.deckName,
  format: state.editingDeck.deckFormat,
  notes: state.editingDeck.deckNotes,
  cards: state.currentDeck,
  relatedTokens: state.currentDeckRelatedTokens
});

let followed: { id: string; subscription: Subscription } | null = null;
let adopting = false;

const adopt = (stored: Deck) => {
  adopting = true;
  setBaseRevision(stored.id, stored.revision);
  useDeckStore.getState().loadDeckToEdit(stored);
  adopting = false;
};

/**
 * Keeps the open deck on its stored copy when something else writes it: a second window, or a
 * restored backup. A window left behind on an old copy used to save that copy over the newer
 * deck. Changes this window has not saved yet are never dropped: they are written, and the
 * version they replace goes to the history (see deckAutosave).
 */
const followStoredDeck = (deckId: string | null) => {
  if (followed?.id === (deckId ?? undefined)) return;
  followed?.subscription.unsubscribe();
  followed = null;
  if (!deckId) return;

  let wasStored = false;
  const subscription = liveQuery(() => db.decks.get(deckId)).subscribe({
    next: (stored) => {
      const state = useDeckStore.getState();
      if (stored) wasStored = true;
      if (state.editingDeck.deckId !== deckId || hasUnsavedChanges()) return;
      if (!stored) {
        if (wasStored) state.cancelEdit();
        else scheduleDeckWrite(workingDeckOf(state, deckId));
      } else if (stored.revision !== baseRevision(deckId)) {
        adopt(stored);
      }
    },
    error: (error: unknown) => logger.error('Failed to follow the open deck:', error)
  });
  followed = { id: deckId, subscription };
};

/**
 * Persistence. The working deck is autosaved to IndexedDB (deckAutosave) and the session is
 * mirrored to localStorage, so a reload reopens the same deck.
 */
useDeckStore.subscribe((state, previous) => {
  const { editingDeck } = state;

  // A deck exists from its first card: adding to an empty workspace starts a new deck. This
  // also covers a list loaded without an id ("new deck from this", importing into no deck).
  if (!editingDeck.deckId && state.currentDeck.length > 0) {
    useDeckStore.setState({
      editingDeck: { ...editingDeck, deckId: newId(), deckName: editingDeck.deckName || i18n.t('deck.unnamedDeck') }
    });
    return;
  }

  const unchanged =
    state.currentDeck === previous.currentDeck &&
    state.currentDeckRelatedTokens === previous.currentDeckRelatedTokens &&
    state.editingDeck === previous.editingDeck;
  if (unchanged) return;

  const deckId = editingDeck.deckId;
  const previousId = previous.editingDeck.deckId;
  // Leaving a deck (done, another deck opened, or deleted): land its last changes and keep a
  // version of where the session ended. snapshotDeck flushes the waiting write first.
  if (previousId && previousId !== deckId) void snapshotDeck(previousId);

  // Opening a stored deck: keep a version of it as it was before this session's edits. A deck
  // created a moment ago has nothing stored yet, and the snapshot is skipped.
  if (deckId && deckId !== previousId) void snapshotDeck(deckId);
  if (deckId && !adopting) scheduleDeckWrite(workingDeckOf(state, deckId));
  writeDraft(sessionOf(state));
  followStoredDeck(deckId);
});

// The draft of an open deck is up to date with IndexedDB from here on, and says so.
useAutosaveStatus.subscribe(({ status }) => {
  const state = useDeckStore.getState();
  if (status === 'saved' && state.editingDeck.deckId) writeDraft(sessionOf(state));
});

// The session restored on boot may hold changes that never reached IndexedDB (the window
// closed inside the write delay), and a pre-autosave draft has never been written at all.
// One that was fully saved writes nothing: the stored deck may be newer than it.
{
  const state = useDeckStore.getState();
  const { deckId } = state.editingDeck;
  if (deckId) {
    const { deck } = initialSession;
    if (deck) setBaseRevision(deckId, deck.revision);
    if (!deck?.saved) scheduleDeckWrite(workingDeckOf(state, deckId));
    followStoredDeck(deckId);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    // localStorage is synchronous, so the session survives even if the IndexedDB write below
    // does not finish before the page is gone.
    flushDraft(sessionOf(useDeckStore.getState()));
    void flushDeckWrite();
  });
}

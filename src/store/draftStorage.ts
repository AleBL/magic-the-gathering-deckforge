import { Card } from '../types/Card';
import { DeckFormat, DeckRelatedToken } from '../types/Deck';
import { STORAGE_KEYS } from '../constants/storage';

/** Which deck the working copy belongs to. */
export interface StoredDeckIdentity {
  id: string;
  name: string;
  format: DeckFormat;
  notes?: string;
  /** The stored revision the copy comes from, and whether that revision already holds all of it. */
  revision?: string;
  saved?: boolean;
}

/**
 * The editing session: the deck open in the editor and its working copy. It lives in
 * localStorage, written synchronously when the page goes away, so a reload or a crash reopens
 * the same deck and loses nothing that autosave had not reached IndexedDB with yet.
 *
 * Before autosave this held only an unsaved draft (no `deck`); such a draft is read the same
 * way and becomes a new untitled deck.
 */
export interface StoredDraft {
  cards: Card[];
  relatedTokens: DeckRelatedToken[];
  deck?: StoredDeckIdentity;
}

const isDeckIdentity = (value: unknown): value is StoredDeckIdentity => {
  if (!value || typeof value !== 'object') return false;
  const { id, name, format } = value as Partial<StoredDeckIdentity>;
  return typeof id === 'string' && id !== '' && typeof name === 'string' && typeof format === 'string';
};

const EMPTY_DRAFT: StoredDraft = { cards: [], relatedTokens: [] };

/** Writes are batched: adding a playset fires four updates in a row. */
const WRITE_DELAY_MS = 250;

let pendingWrite: ReturnType<typeof setTimeout> | null = null;

export function readDraft(): StoredDraft {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.draftDeck);
    if (!raw) return EMPTY_DRAFT;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return EMPTY_DRAFT;
    const { cards, relatedTokens, deck } = parsed as Partial<StoredDraft>;
    return {
      cards: Array.isArray(cards) ? cards : [],
      relatedTokens: Array.isArray(relatedTokens) ? relatedTokens : [],
      ...(isDeckIdentity(deck) ? { deck } : {})
    };
  } catch {
    // Unreadable or blocked storage: start empty rather than fail to boot.
    return EMPTY_DRAFT;
  }
}

function writeNow(draft: StoredDraft) {
  try {
    if (draft.cards.length === 0 && draft.relatedTokens.length === 0 && !draft.deck) {
      localStorage.removeItem(STORAGE_KEYS.draftDeck);
    } else {
      localStorage.setItem(STORAGE_KEYS.draftDeck, JSON.stringify(draft));
    }
  } catch {
    // Quota or private mode: the draft still lives in memory for this session.
  }
}

export function writeDraft(draft: StoredDraft) {
  if (pendingWrite) clearTimeout(pendingWrite);
  pendingWrite = setTimeout(() => {
    pendingWrite = null;
    writeNow(draft);
  }, WRITE_DELAY_MS);
}

/** Flushes a batched write immediately; used before the page goes away and by tests. */
export function flushDraft(draft: StoredDraft) {
  if (pendingWrite) clearTimeout(pendingWrite);
  pendingWrite = null;
  writeNow(draft);
}

import { create } from 'zustand';
import { db } from '../db/database';
import i18n from '../plugins/i18n';
import { Card } from '../types/Card';
import { Deck, DeckFormat, DeckRelatedToken } from '../types/Deck';
import { newId } from '../utils/id';
import { logger } from '../utils/logger';
import { saveDeckSnapshotIfChanged } from '../services/deckVersionService';
import { requestPersistenceOnce } from '../services/storagePersistence';

/**
 * Autosave for the deck being edited. Every change to the working deck reaches IndexedDB a
 * moment later, so there is no Save button and nothing to lose by closing the window. The
 * version history is the undo: a snapshot is taken when an editing session starts and when it
 * ends, and on demand (Ctrl+S).
 */

export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface AutosaveStatusState {
  status: AutosaveStatus;
}

export const useAutosaveStatus = create<AutosaveStatusState>(() => ({ status: 'idle' }));

const setStatus = (status: AutosaveStatus) => useAutosaveStatus.setState({ status });

export interface WorkingDeck {
  id: string;
  name: string;
  format: DeckFormat;
  notes?: string;
  cards: Card[];
  relatedTokens: DeckRelatedToken[];
}

/** Long enough to fold a playset's four adds into one write. */
const WRITE_DELAY_MS = 500;

let timer: ReturnType<typeof setTimeout> | null = null;
let pending: WorkingDeck | null = null;
/** Writes and snapshots run one after another, so a snapshot never reads a half-written deck. */
let queue: Promise<void> = Promise.resolve();
/** Decks deleted while a write was still waiting: the write must not bring them back. */
const discarded = new Set<string>();
/** The stored revision this window's copy comes from. */
let base: { id: string; revision?: string } | null = null;
let unsaved = false;

/** Whether the working copy holds changes IndexedDB does not have yet. */
export const hasUnsavedChanges = (): boolean => unsaved;

export const baseRevision = (deckId: string): string | undefined => (base?.id === deckId ? base.revision : undefined);

export function setBaseRevision(deckId: string, revision: string | undefined): void {
  base = { id: deckId, revision };
}

const enqueue = (task: () => Promise<void>): Promise<void> => {
  queue = queue.then(task, task);
  return queue;
};

async function writeDeck(working: WorkingDeck): Promise<void> {
  if (discarded.has(working.id)) {
    unsaved = pending !== null;
    return;
  }
  const revision = newId();
  try {
    const existing = await db.transaction('rw', db.decks, db.deckVersions, async () => {
      const current = await db.decks.get(working.id);
      // Another window saved this deck since this one read it. The last edit wins, but what it
      // replaces stays in the version history.
      if (current && base?.id === working.id && current.revision !== base.revision) {
        await saveDeckSnapshotIfChanged(current);
      }
      // Keeps what the editor does not own (cover, tags, created date) from the stored deck.
      const deck: Deck = {
        ...current,
        id: working.id,
        name: working.name.trim() || i18n.t('deck.unnamedDeck'),
        format: working.format,
        notes: working.notes,
        cards: working.cards,
        relatedTokens: working.relatedTokens,
        createdAt: current?.createdAt ?? new Date().toISOString(),
        revision
      };
      await db.decks.put(deck);
      return current;
    });
    setBaseRevision(working.id, revision);
    unsaved = pending !== null;
    // Asked on the first deck rather than on boot: the browser only grants persistent storage
    // to an origin the user has engaged with, and there is nothing to protect until now.
    if (!existing) void requestPersistenceOnce();
    setStatus(pending ? 'saving' : 'saved');
  } catch (error) {
    logger.error('Autosave failed:', error);
    setStatus('error');
  }
}

/** Writes whatever is waiting now. Resolves once every queued write has landed. */
export function flushDeckWrite(): Promise<void> {
  if (timer) clearTimeout(timer);
  timer = null;
  const working = pending;
  pending = null;
  return working ? enqueue(() => writeDeck(working)) : queue;
}

/** Queues the working deck for a write; repeated calls inside the delay keep only the last. */
export function scheduleDeckWrite(working: WorkingDeck): void {
  // Editing a deck again (after undoing its deletion) lifts the discard.
  discarded.delete(working.id);
  pending = working;
  unsaved = true;
  setStatus('saving');
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    void flushDeckWrite();
  }, WRITE_DELAY_MS);
}

/** Drops a waiting write for a deck that is being deleted. */
export function discardDeckWrite(deckId: string): void {
  discarded.add(deckId);
  if (pending?.id === deckId) {
    pending = null;
    unsaved = false;
    if (timer) clearTimeout(timer);
    timer = null;
    setStatus('idle');
  }
}

/** Snapshots the stored deck once every earlier write has landed. Resolves to whether it did. */
export function snapshotDeck(deckId: string): Promise<boolean> {
  let saved = false;
  return flushDeckWrite()
    .then(() =>
      enqueue(async () => {
        if (discarded.has(deckId)) return;
        try {
          const deck = await db.decks.get(deckId);
          if (deck) saved = (await saveDeckSnapshotIfChanged(deck)) !== null;
        } catch (error) {
          logger.error('Failed to snapshot deck version:', error);
        }
      })
    )
    .then(() => saved);
}

/** For tests: forget queued work between cases. */
export function resetDeckAutosave(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  pending = null;
  queue = Promise.resolve();
  discarded.clear();
  base = null;
  unsaved = false;
  setStatus('idle');
}

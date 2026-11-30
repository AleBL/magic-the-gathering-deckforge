import { logger } from '../../utils/logger';
import { Card } from '../../types/Card';
import { Deck, DeckFormat, DeckRelatedToken } from '../../types/Deck';
import { db } from '../../db/database';
import { saveDeckSnapshotIfChanged } from '../../services/deckVersionService';

export interface DeckWriteResult {
  success: boolean;
  errorKey?: string;
}

/** Snapshots a deck after a successful save; never fails the save itself. */
async function snapshotQuietly(deck: Deck): Promise<void> {
  try {
    await saveDeckSnapshotIfChanged(deck);
  } catch (error) {
    logger.error('Failed to snapshot deck version:', error);
  }
}

/**
 * Updating a stored deck outside the editor (notes, name and format), answering with a result
 * instead of a toast. New decks are created by autosave (store/deckAutosave), not here.
 */
export function useDeckSaving() {
  const saveEditedDeck = async (
    id: string,
    name: string,
    format: DeckFormat,
    cards: Card[],
    notes?: string,
    relatedTokens?: DeckRelatedToken[]
  ): Promise<DeckWriteResult> => {
    try {
      const existing = await db.decks.get(id);

      if (!existing) {
        return { success: false, errorKey: 'deck.deckGoneError' };
      }

      const updated: Deck = {
        ...existing,
        name: name.trim(),
        format,
        cards,
        notes,
        relatedTokens: relatedTokens || existing.relatedTokens
      };
      await db.decks.put(updated);
      await snapshotQuietly(updated);
      return { success: true };
    } catch (error) {
      logger.error('Failed to save edited deck:', error);
      return { success: false, errorKey: 'deck.saveError' };
    }
  };

  return { saveEditedDeck };
}

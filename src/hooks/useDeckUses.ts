import { useCallback, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { Card } from '../types/Card';
import { Deck } from '../types/Deck';

export interface DeckUse {
  deck: Deck;
  copies: number;
}

const NO_USES: DeckUse[] = [];
/** Every printing of a card is the same card to a deck; the name stands in where the id is missing. */
const keyOf = (card: Card) => card.oracle_id || card.name;

/** Which saved decks run a card, the one with the most copies first. */
export function useDeckUses(): (card: Card) => DeckUse[] {
  const decks = useLiveQuery(() => db.decks.toArray(), []);
  const uses = useMemo(() => {
    const map = new Map<string, DeckUse[]>();
    for (const deck of decks ?? []) {
      const copies = new Map<string, number>();
      for (const card of deck.cards) copies.set(keyOf(card), (copies.get(keyOf(card)) ?? 0) + 1);
      for (const [key, count] of copies) map.set(key, [...(map.get(key) ?? []), { deck, copies: count }]);
    }
    for (const list of map.values()) list.sort((a, b) => b.copies - a.copies || a.deck.name.localeCompare(b.deck.name));
    return map;
  }, [decks]);
  return useCallback((card: Card) => uses.get(keyOf(card)) ?? NO_USES, [uses]);
}

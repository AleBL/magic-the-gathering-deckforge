import { Card } from '../types/Card';
import { DeckZone } from '../types/enums';

// `Card.id` is the printing, shared by all four copies of an edition. Changing one copy's art has
// to address a single entry, which is what `instanceId` is for; removing a copy or moving copies
// between zones addresses a row of the deck, the copies `isSameRow` calls interchangeable.

let counter = 0;

/** Unique within a session, which is all a deck entry needs: they are never cross-referenced. */
export function newDeckEntryId(): string {
  counter += 1;
  return `${Date.now().toString(36)}-${counter.toString(36)}`;
}

export const deckEntryId = (card: Card): string => card.instanceId ?? card.id;

/** A card carries no zone until one is assigned, so an unset zone is the main deck. */
export const zoneOf = (card: Card): DeckZone => card.zone ?? DeckZone.MAIN;

export const isSameRow = (a: Card, b: Card): boolean => a.id === b.id && zoneOf(a) === zoneOf(b);

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const SUFFIXED_PRINTING_ID = new RegExp(`^(${UUID})-${UUID}$`, 'i');

/**
 * Before `instanceId` existed, an import gave each copy its own id by appending a uuid to the
 * printing's. Everything that addresses a printing (the list's grouping, rulings, the
 * collection) then saw four different cards, so an imported playset showed as four rows of
 * one. The printing id comes back, and the old unique id becomes the entry id it stood in for.
 */
export function withPrintingIds(cards: Card[]): Card[] {
  if (!cards.some((card) => SUFFIXED_PRINTING_ID.test(card.id))) return cards;
  return cards.map((card) => {
    const match = SUFFIXED_PRINTING_ID.exec(card.id);
    if (!match) return card;
    return { ...card, id: match[1], instanceId: card.instanceId ?? card.id };
  });
}

// Decks saved before `instanceId` existed come back without one, and two copies sharing a
// fallback id bring back the bug the field was added to kill.
export function withDeckEntryIds(cards: Card[]): Card[] {
  const repaired = withPrintingIds(cards);
  if (repaired.every((card) => card.instanceId)) return repaired;
  return repaired.map((card) => (card.instanceId ? card : { ...card, instanceId: newDeckEntryId() }));
}

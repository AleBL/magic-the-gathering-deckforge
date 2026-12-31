import { TFunction } from 'i18next';
import { Deck } from '../../types/Deck';
import { DeckZone } from '../../types/enums';
import { zoneOf } from '../../utils/deckEntry';
import { requiredDeckSize } from '../../utils/deckValidator';

/** A deck's size where decks are listed: "38 of 100" while it is short of its format, else the count. */
export function deckCount(deck: Deck, t: TFunction): string {
  const size = requiredDeckSize(deck.format);
  const main = deck.cards.filter((card) => zoneOf(card) === DeckZone.MAIN).length;
  return main < size ? t('deck.countOf', { count: main, size }) : String(main);
}

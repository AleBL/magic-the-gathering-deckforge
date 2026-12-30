import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { Card } from '../../types/Card';
import type { Deck } from '../../types/Deck';
import { resolveDeckCoverArt } from '../../utils/deckCover';
import type { ValidationResult } from '../../utils/deckValidator';
import { DeckCollectionSummary } from './DeckCollectionSummary';
import DeckValidationBadge from './DeckValidationBadge';

interface DeckNoticesProps {
  /** The slot this one fills: under the name in the cover's header, or on the page below it. */
  readonly slot: 'header' | 'page';
  readonly isShown: boolean;
  /** The open saved deck; null in the editor. */
  readonly deck: Deck | null;
  readonly cards: Card[];
  readonly validation: ValidationResult;
  readonly formatKey: string;
}

/** What is wrong with the open deck and what it lacks, one line each. */
export function DeckNotices({ slot, isShown, deck, cards, validation, formatKey }: DeckNoticesProps) {
  // The cover's header has room for them under the name; a phone's has not.
  const isWide = useMediaQuery('(min-width: 640px)');
  const home = isWide && deck && resolveDeckCoverArt(deck) ? 'header' : 'page';
  if (!isShown || slot !== home) return null;

  return (
    <div key={deck?.id} className="deck-notices">
      <DeckValidationBadge validation={validation} formatKey={formatKey} hideWhenValid={deck !== null} />
      <DeckCollectionSummary cards={cards} />
    </div>
  );
}

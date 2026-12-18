import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuPlus } from 'react-icons/lu';
import { Card } from '../../types/Card';
import { useMediaQuery } from '../../hooks/useMediaQuery';

interface CardAddBarProps {
  readonly card: Card;
  readonly onAdd: (card: Card) => void;
  /** Copies of this card already in the open deck. */
  readonly inDeckCount: number;
  /** The open deck's name; null when the add will start a new deck. */
  readonly targetName: string | null;
}

/** How long a finger rests on Add before it adds a playset instead of one copy. */
const LONG_PRESS_MS = 500;
const PLAYSET = 4;

/**
 * The search result's one way into a deck: a labelled button the card's width under it, always
 * visible, with how many copies the open deck holds. It replaced a hover-only "+" that sat next to
 * the collection's own "+", which keyboard and touch never reached and readers mixed up.
 *
 * A screen of results carries a dozen of them, so at rest it is a quiet page button and takes the
 * action's vermilion only under the pointer. Shift+click, or a long press on touch, adds a playset.
 */
export function CardAddBar({ card, onAdd, inDeckCount, targetName }: CardAddBarProps) {
  const { t } = useTranslation();
  const isCoarse = useMediaQuery('(pointer: coarse)');
  const [shownWithCount] = useState(inDeckCount);
  const pressTimer = useRef<number | null>(null);
  // Set when a long press already added the playset, so the click that ends it adds nothing.
  const pressAdded = useRef(false);

  const add = (copies: number) => {
    for (let copy = 0; copy < copies; copy += 1) onAdd(card);
  };

  const cancelPress = () => {
    if (pressTimer.current !== null) window.clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };

  useEffect(() => cancelPress, []);

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
      <button
        type="button"
        onPointerDown={(event) => {
          if (event.pointerType !== 'touch') return;
          pressAdded.current = false;
          cancelPress();
          pressTimer.current = window.setTimeout(() => {
            pressTimer.current = null;
            pressAdded.current = true;
            add(PLAYSET);
            navigator.vibrate?.(12);
          }, LONG_PRESS_MS);
        }}
        onPointerUp={cancelPress}
        onPointerLeave={cancelPress}
        onPointerCancel={cancelPress}
        // A long press opens the system menu on Android; here it means "four".
        onContextMenu={(event) => {
          if (isCoarse) event.preventDefault();
        }}
        onClick={(event) => {
          if (pressAdded.current) {
            pressAdded.current = false;
            return;
          }
          add(event.shiftKey ? PLAYSET : 1);
        }}
        className="card-add-button secondary-button w-full h-9 px-2.5 text-sm font-semibold gap-1"
        aria-label={
          targetName
            ? t('cardDetails.addToNamedDeck', { card: card.name, deck: targetName })
            : t('cardDetails.addToNewDeck', { card: card.name })
        }
        title={isCoarse ? t('cardDetails.addPlaysetTouchHint') : t('cardDetails.addPlaysetHint')}
      >
        <LuPlus aria-hidden="true" className="card-add-plus" />
        {t('cardDetails.add')}
      </button>
      {inDeckCount > 0 ? (
        // Keyed on the count: an add mounts it again, which replays its bump; a result shown
        // with copies already in the deck does not bump.
        <span
          key={inDeckCount}
          className={`in-deck-count inline-flex items-center gap-1 text-xs text-fg-secondary tabular-nums min-w-0 ${
            inDeckCount === shownWithCount ? '' : 'in-deck-count-bump'
          }`}
        >
          <LuCheck aria-hidden="true" className="shrink-0 text-select" />
          <span className="truncate">{t('cardDetails.inDeckCount', { count: inDeckCount })}</span>
        </span>
      ) : null}
    </div>
  );
}

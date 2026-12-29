import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuMinus, LuPlus } from 'react-icons/lu';
import { useDeckStore } from '../../store/useDeckStore';
import { copyLimit } from '../../utils/deckValidator';
import { localizedCardName } from '../../utils/cardFaces';
import { Card } from '../../types/Card';
import { flyToDeck } from '../../utils/flyToDeck';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useLongPress } from '../../hooks/useLongPress';

interface CardAddBarProps {
  readonly card: Card;
  readonly onAdd: (card: Card) => void;
  /** Copies of this card already in the open deck. */
  readonly inDeckCount: number;
  /** The open deck's name; null when the add will start a new deck. */
  readonly targetName: string | null;
}

const PLAYSET = 4;
const TOUCH = ['touch'] as const;

/**
 * The search result's one way into a deck, always visible under the card: "Add", and once the open
 * deck holds the card, its copies between a minus and a plus. The collection has no control here:
 * two steppers side by side were read as one.
 *
 * A screen of results carries a dozen of them, so at rest Add is a quiet page button and takes the
 * action's vermilion only under the pointer. Shift+click, or a long press on touch, adds a playset.
 */
export function CardAddBar({ card, onAdd, inDeckCount, targetName }: CardAddBarProps) {
  const { t } = useTranslation();
  const isCoarse = useMediaQuery('(pointer: coarse)');
  const [shownWithCount] = useState(inDeckCount);
  const removeCard = useDeckStore((state) => state.removeCard);
  const isInDeck = inDeckCount > 0;
  const format = useDeckStore((state) => state.editingDeck.deckFormat);
  const limit = copyLimit(card, format);
  const isFull = inDeckCount >= limit;

  // The first copy swaps Add for the stepper, and the last one back: the focus goes along, or a
  // keyboard would be thrown to the top of the page. The grid's + and − press these with the
  // focus on the card, where it stays.
  const addRef = useRef<HTMLButtonElement>(null);
  const hadFocus = useRef(false);
  const noteFocus = () => {
    hadFocus.current = document.activeElement?.matches('[data-add], [data-remove]') ?? false;
  };
  useEffect(() => {
    if (hadFocus.current) addRef.current?.focus();
    hadFocus.current = false;
  }, [isInDeck]);

  const add = (copies: number) => {
    noteFocus();
    if (addRef.current) flyToDeck(addRef.current);
    for (let copy = 0; copy < copies; copy += 1) onAdd(card);
  };

  const removeOne = () => {
    noteFocus();
    const { currentDeck } = useDeckStore.getState();
    const copy =
      currentDeck.find((entry) => entry.id === card.id) ?? currentDeck.findLast((entry) => entry.name === card.name);
    if (copy) removeCard(copy.id);
  };

  // Touch has no Shift: holding the button adds the playset.
  const longPress = useLongPress(() => add(PLAYSET), { pointerTypes: TOUCH });
  const addProps = {
    ...longPress.handlers,
    ref: addRef,
    'data-add': true,
    title: isFull
      ? t('cardDetails.copyLimit', { count: limit })
      : isCoarse
        ? t('cardDetails.addPlaysetTouchHint')
        : t('cardDetails.addPlaysetHint'),
    onClick: (event: React.MouseEvent) => {
      if (longPress.consumeLongPress()) return;
      add(event.shiftKey ? PLAYSET : 1);
    }
  };

  if (isInDeck) {
    const name = localizedCardName(card);
    return (
      <div className="stepper card-add-stepper" data-full={isFull || undefined}>
        <button type="button" data-remove onClick={removeOne} aria-label={t('cardDetails.removeCopyOf', { name })}>
          <LuMinus aria-hidden="true" />
        </button>
        <span aria-live="polite" className="in-deck-count">
          <b key={inDeckCount} className={inDeckCount === shownWithCount ? undefined : 'count-roll'}>
            {inDeckCount}
          </b>{' '}
          <span className="in-deck-word">
            {isFull ? t('cardDetails.ofLimit', { count: limit }) : t('cardDetails.inDeckShort')}
          </span>
        </span>
        <button type="button" {...addProps} aria-label={t('cardDetails.addCopyOf', { name })}>
          <LuPlus aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      {...addProps}
      className="card-add-button secondary-button w-full h-9 px-2.5 text-sm font-semibold gap-1"
      aria-label={
        targetName
          ? t('cardDetails.addToNamedDeck', { card: card.name, deck: targetName })
          : t('cardDetails.addToNewDeck', { card: card.name })
      }
    >
      <LuPlus aria-hidden="true" className="card-add-plus" />
      {t('cardDetails.add')}
    </button>
  );
}

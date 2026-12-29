import { useTranslation } from 'react-i18next';
import { LuMinus, LuPlus } from 'react-icons/lu';
import { ListPlusIcon } from '../icons';
import { Card } from '../../types/Card';
import { DeckZone } from '../../types/enums';

interface CardItemHoverControlsProps {
  readonly card: Card;
  readonly showRemoveButton: boolean;
  readonly onAddToDeck?: (card: Card) => void;
  /** A search result with the add bar under it: the bar is the add, not a hover "+". */
  readonly hideAdd?: boolean;
  readonly onRemoveFromDeck?: (card: Card) => void;
  readonly onUpdateCardZone?: (cardId: string, zone: DeckZone) => void;
}

/**
 * The bottom bar: remove, zone move, and add buttons. It fades in on hover and on keyboard
 * focus, so Tab never lands on a control nobody can see.
 */
export function CardItemHoverControls({
  card,
  showRemoveButton,
  onAddToDeck: onAddProp,
  hideAdd = false,
  onRemoveFromDeck,
  onUpdateCardZone
}: CardItemHoverControlsProps) {
  const { t } = useTranslation();
  const onAddToDeck = hideAdd ? undefined : onAddProp;

  if (!onAddToDeck && !onRemoveFromDeck && !onUpdateCardZone) return null;

  // On a deck card the button adds one more copy. On a search result it adds the card to the
  // deck, so it gets its own name and the list icon: the collection stepper beside it already
  // owns the bare "+".
  const addLabel = showRemoveButton ? t('cardDetails.addCopy') : t('cardDetails.addToDeck');
  const AddIcon = showRemoveButton ? LuPlus : ListPlusIcon;

  return (
    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity z-30 pointer-events-none card-tools">
      {showRemoveButton && onRemoveFromDeck && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemoveFromDeck(card);
          }}

          title={t('cardDetails.remove')}
        >
          <LuMinus />
        </button>
      )}
      {onUpdateCardZone && card.zone && (
        <div className="card-tools-zones">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdateCardZone(card.id, DeckZone.MAIN);
            }}
            aria-pressed={card.zone === DeckZone.MAIN}
            title={t('deck.printFilters.main')}
            aria-label={t('deck.printFilters.main')}
          >
            M
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdateCardZone(card.id, DeckZone.SIDEBOARD);
            }}
            aria-pressed={card.zone === DeckZone.SIDEBOARD}
            title={t('deck.printFilters.sideboard')}
            aria-label={t('deck.printFilters.sideboard')}
          >
            S
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdateCardZone(card.id, DeckZone.MAYBEBOARD);
            }}
            aria-pressed={card.zone === DeckZone.MAYBEBOARD}
            title={t('deck.printFilters.maybeboard')}
            aria-label={t('deck.printFilters.maybeboard')}
          >
            ?
          </button>
        </div>
      )}
      {onAddToDeck && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAddToDeck(card);
          }}

          title={addLabel}
          aria-label={addLabel}
        >
          <AddIcon />
        </button>
      )}
    </div>
  );
}

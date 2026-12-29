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
    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex flex-row gap-2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity z-30 pointer-events-none items-center justify-center bg-black/65 p-1.5 rounded-full shadow-lg border border-white/10">
      {showRemoveButton && onRemoveFromDeck && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemoveFromDeck(card);
          }}
          className="w-11 h-11 sm:w-8 sm:h-8 rounded-full bg-danger-fill text-on-danger flex items-center justify-center text-xs sm:text-xs font-semibold shadow-md hover:bg-danger-fill transition pointer-events-auto"
          title={t('cardDetails.remove')}
        >
          <LuMinus />
        </button>
      )}
      {onUpdateCardZone && card.zone && (
        <div className="flex gap-1 pointer-events-auto border-l border-r border-white/20 px-1.5 mx-0.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdateCardZone(card.id, DeckZone.MAIN);
            }}
            className={`zone-menu-item w-10 h-10 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs sm:text-xs font-semibold transition ${
              card.zone === DeckZone.MAIN
                ? 'bg-primary text-on-primary ring-2 ring-white/50'
                : 'bg-slate-700/80 text-gray-300 hover:bg-surface-3 hover:text-white'
            }`}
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
            className={`zone-menu-item w-10 h-10 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs sm:text-xs font-semibold transition ${
              card.zone === DeckZone.SIDEBOARD
                ? 'bg-surface-3 text-fg ring-2 ring-white/50'
                : 'bg-slate-700/80 text-gray-300 hover:bg-surface-3 hover:text-white'
            }`}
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
            className={`zone-menu-item w-10 h-10 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs sm:text-xs font-semibold transition ${
              card.zone === DeckZone.MAYBEBOARD
                ? 'bg-warning-fill text-on-warning ring-2 ring-white/50'
                : 'bg-slate-700/80 text-gray-300 hover:bg-warning-fill hover:text-on-warning'
            }`}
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
          className="w-11 h-11 sm:w-8 sm:h-8 rounded-full bg-primary text-on-primary flex items-center justify-center text-sm sm:text-xs font-semibold shadow-md hover:bg-primary-hover transition pointer-events-auto"
          title={addLabel}
          aria-label={addLabel}
        >
          <AddIcon />
        </button>
      )}
    </div>
  );
}

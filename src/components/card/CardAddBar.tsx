import { useTranslation } from 'react-i18next';
import { LuPlus } from 'react-icons/lu';
import { Card } from '../../types/Card';

interface CardAddBarProps {
  readonly card: Card;
  readonly onAdd: (card: Card) => void;
  /** Copies of this card already in the open deck. */
  readonly inDeckCount: number;
  /** The open deck's name; null when the add will start a new deck. */
  readonly targetName: string | null;
}

/**
 * The search result's one way into a deck: a labelled button the card's width under it, always
 * visible, outlined in the accent and filled on hover, with how many copies the open deck holds. It replaced a hover-only "+" that sat next to the
 * collection's own "+", which keyboard and touch never reached and readers mixed up.
 */
export function CardAddBar({ card, onAdd, inDeckCount, targetName }: CardAddBarProps) {
  const { t } = useTranslation();

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
      <button
        type="button"
        onClick={(event) => {
          // Shift adds a playset: four copies in one click.
          const copies = event.shiftKey ? 4 : 1;
          for (let copy = 0; copy < copies; copy += 1) onAdd(card);
        }}
        className="secondary-button w-full h-9 px-2.5 text-sm font-semibold gap-1 text-accent border-[1.5px] border-accent hover:bg-primary hover:border-primary hover:text-on-primary"
        aria-label={
          targetName
            ? t('cardDetails.addToNamedDeck', { card: card.name, deck: targetName })
            : t('cardDetails.addToNewDeck', { card: card.name })
        }
        title={t('cardDetails.addPlaysetHint')}
      >
        <LuPlus aria-hidden="true" />
        {t('cardDetails.add')}
      </button>
      {inDeckCount > 0 ? (
        <span className="text-xs text-fg-secondary tabular-nums truncate">
          {t('cardDetails.inDeckCount', { count: inDeckCount })}
        </span>
      ) : null}
    </div>
  );
}

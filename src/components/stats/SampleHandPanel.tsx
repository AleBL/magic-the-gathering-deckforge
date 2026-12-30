import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPlus } from 'react-icons/lu';
import { RefreshIcon, SuccessIcon, UndoIcon, WarningIcon } from '../icons';
import { Card } from '../../types/Card';
import { isLandCard } from '../../utils/cardTypePredicates';
import { getCardItemImageUrl } from '../../utils/cardImage';
import { localizedCardName } from '../../utils/cardFaces';
import {
  canDraw,
  handSize,
  judgeHand,
  libraryOf,
  newHand,
  OPENING_HAND_SIZE,
  visibleCards
} from '../../utils/sampleHand';

interface SampleHandPanelProps {
  currentDeck: Card[];
}

/**
 * A glance at what the deck opens with, without the full simulator: a fresh seven, a
 * mulligan that shows one card fewer, and the next draws.
 */
function SampleHandPanel({ currentDeck }: SampleHandPanelProps) {
  const { t } = useTranslation();
  const [hand, setHand] = useState(() => newHand(currentDeck));
  // Counts the deals: a new one lays its cards down again.
  const [deal, setDeal] = useState(0);
  const [handDeck, setHandDeck] = useState(currentDeck);
  const library = useMemo(() => libraryOf(currentDeck), [currentDeck]);

  // A deck edit invalidates the hand on screen; deal again from the new list.
  if (handDeck !== currentDeck) {
    setHandDeck(currentDeck);
    setHand(newHand(currentDeck));
  }

  const dealHand = (mulligans?: number) => {
    setHand(newHand(currentDeck, mulligans));
    setDeal((count) => count + 1);
  };

  if (library.length < OPENING_HAND_SIZE) return null;

  const cards = visibleCards(hand);
  const lands = cards.slice(0, handSize(hand)).filter((card) => isLandCard(card)).length;

  const verdict = judgeHand(lands, handSize(hand));

  return (
    <section className="md:col-span-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="rule-heading font-display">{t('stats.sampleHand')}</h3>
          <p className="hand-verdict" aria-live="polite">
            {verdict === 'keep' ? (
              <SuccessIcon className="text-success" aria-hidden="true" />
            ) : (
              <WarningIcon className="text-warning" aria-hidden="true" />
            )}
            <strong>{t(`stats.handVerdict.${verdict}`)}</strong>
            <span>
              {t('playtest.openingHandLands', { count: lands })} {t('stats.handOf', { count: handSize(hand) })}
              {hand.drawn > 0 ? ` ${t('stats.sampleHandDrawn', { count: hand.drawn })}` : ''}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="secondary-button" onClick={() => dealHand()}>
            <RefreshIcon aria-hidden="true" />
            {t('stats.newHand')}
          </button>
          <button
            type="button"
            className="secondary-button"
            disabled={handSize(hand) <= 1}
            onClick={() => dealHand(hand.mulligans + 1)}
          >
            <UndoIcon aria-hidden="true" />
            {t('stats.mulliganTo', { count: handSize(hand) - 1 })}
          </button>
          <button
            type="button"
            className="secondary-button"
            disabled={!canDraw(hand)}
            onClick={() => setHand({ ...hand, drawn: hand.drawn + 1 })}
          >
            <LuPlus aria-hidden="true" />
            {t('stats.drawNext')}
          </button>
        </div>
      </div>

      <ul
        key={deal}
        className="sample-hand"
        style={{ '--hand-cols': Math.ceil(cards.length / 2) } as React.CSSProperties}
        aria-label={t('stats.sampleHand')}
      >
        {cards.map((card, index) => (
          <li
            key={`${card.instanceId ?? card.id}-${index}`}
            style={{ '--deal': index < handSize(hand) ? index : 0 } as React.CSSProperties}
          >
            <img
              src={getCardItemImageUrl(card, 'large')}
              alt={localizedCardName(card)}
              loading="lazy"
              className={`aspect-[5/7] w-full rounded-[4.5%/3.2%] border object-cover ${
                index >= handSize(hand) ? 'border-accent' : 'border-line'
              }`}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default SampleHandPanel;

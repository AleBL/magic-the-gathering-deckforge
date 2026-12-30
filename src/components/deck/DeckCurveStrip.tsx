import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { computeDeckStatistics } from '../../utils/deckStatistics';
import { formatNumber } from '../../utils/numberFormat';

const CURVE_STEPS = ['0', '1', '2', '3', '4', '5', '6', '7+'] as const;

/**
 * While a deck is built, what it is turning into stays in view above its list: the mana curve
 * and the counts a player checks after every card. The analysis has them all, but in the editor
 * it opened over the deck it was describing.
 */
export function DeckCurveStrip({ cards }: { cards: Card[] }) {
  const { t } = useTranslation();
  const stats = useMemo(() => computeDeckStatistics(cards), [cards]);
  const tallest = Math.max(1, stats.maximumConvertedManaCostCount);
  const spells = (stats.cardTypeCounts.instant ?? 0) + (stats.cardTypeCounts.sorcery ?? 0);

  return (
    <div className="deck-curve-strip">
      <figure className="deck-curve-strip-curve">
        <figcaption className="sr-only">{t('deck.stripCurve')}</figcaption>
        {CURVE_STEPS.map((step) => {
          const count = Number(stats.convertedManaCostCounts[step] ?? 0);
          return (
            <span key={step} className="deck-curve-strip-step" title={t('deck.stripStep', { value: step, count })}>
              <span className="deck-curve-strip-count" aria-hidden="true">
                {count || ''}
              </span>
              <span
                className="deck-curve-strip-bar"
                style={{ height: `${(count / tallest) * 100}%` }}
                aria-hidden="true"
              />
              <span className="deck-curve-strip-value" aria-hidden="true">
                {step}
              </span>
              <span className="sr-only">{t('deck.stripStep', { value: step, count })}</span>
            </span>
          );
        })}
      </figure>
      <dl className="deck-curve-strip-facts">
        <div>
          <dt>{t('deck.stripLands')}</dt>
          <dd>
            {stats.totalLands}
            <span className="deck-curve-strip-of">
              {t('deck.stripLandShare', {
                percent: formatNumber(stats.totalCards > 0 ? (stats.totalLands / stats.totalCards) * 100 : 0)
              })}
            </span>
          </dd>
        </div>
        <div>
          <dt>{t('deck.stripAverage')}</dt>
          <dd>{formatNumber(Number(stats.averageConvertedManaCost), 2)}</dd>
        </div>
        <div>
          <dt>{t('deck.stripCreatures')}</dt>
          <dd>{stats.cardTypeCounts.creature ?? 0}</dd>
        </div>
        <div>
          <dt>{t('deck.stripSpells')}</dt>
          <dd>{spells}</dd>
        </div>
      </dl>
    </div>
  );
}

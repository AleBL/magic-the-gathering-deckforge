import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { DeckZone } from '../../types/enums';
import { computeDeckStatistics } from '../../utils/deckStatistics';
import { formatNumber, formatPrice } from '../../utils/numberFormat';

const CURVE_STEPS = ['0', '1', '2', '3', '4', '5', '6', '7+'] as const;

const useMainStatistics = (cards: Card[]) =>
  useMemo(() => computeDeckStatistics(cards.filter((card) => (card.zone ?? DeckZone.MAIN) === DeckZone.MAIN)), [cards]);

/**
 * An open deck in one look: its curve and the figures asked of any list. They were two presses
 * away, in the analysis; a plate over the cover's corner holds them without moving a card down.
 */
export function DeckFacts({ cards }: { readonly cards: Card[] }) {
  const { t } = useTranslation();
  const stats = useMainStatistics(cards);
  const tallest = Math.max(1, stats.maximumConvertedManaCostCount);
  const facts = [
    ['factLands', String(stats.totalLands)],
    ['factAverage', formatNumber(Number(stats.averageConvertedManaCost), 2)],
    ['factCreatures', String(stats.cardTypeCounts.creature ?? 0)],
    ...(stats.totalUsdPrice > 0 ? [['factPrice', formatPrice(stats.totalUsdPrice, 'usd')]] : [])
  ];

  return (
    <div className="deck-facts" role="group" aria-label={t('deck.factsLabel')}>
      <span className="deck-facts-curve" aria-hidden="true">
        {CURVE_STEPS.map((step) => (
          <span
            key={step}
            style={{ height: `${(Number(stats.convertedManaCostCounts[step] ?? 0) / tallest) * 100}%` }}
          />
        ))}
      </span>
      <dl>
        {facts.map(([key, value]) => (
          <div key={key}>
            <dt>{t(`deck.${key}`)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The same figures in words after the count, where a phone has no room for the plate. */
export function DeckFactsLine({ cards }: { readonly cards: Card[] }) {
  const { t } = useTranslation();
  const stats = useMainStatistics(cards);
  const average = formatNumber(Number(stats.averageConvertedManaCost), 2);
  return <span className="deck-facts-line">, {t('deck.factsLine', { lands: stats.totalLands, average })}</span>;
}

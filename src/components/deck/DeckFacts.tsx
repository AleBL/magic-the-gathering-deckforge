import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { DeckZone } from '../../types/enums';
import { zoneOf } from '../../utils/deckEntry';
import { computeDeckStatistics } from '../../utils/deckStatistics';
import { ANALYSIS_CHAPTER_LABEL, type AnalysisChapter } from '../stats/analysisChapters';
import { formatNumber, formatPrice } from '../../utils/numberFormat';

const CURVE_STEPS = ['0', '1', '2', '3', '4', '5', '6', '7+'] as const;

const useMainStatistics = (cards: Card[]) =>
  useMemo(() => computeDeckStatistics(cards.filter((card) => zoneOf(card) === DeckZone.MAIN)), [cards]);

/**
 * An open deck in one look: its curve and the figures asked of any list. They were two presses
 * away, in the analysis; a plate over the cover's corner holds them without moving a card down.
 */
export function DeckFacts({
  cards,
  onOpenChapter
}: {
  readonly cards: Card[];
  readonly onOpenChapter?: (chapter: AnalysisChapter) => void;
}) {
  const { t } = useTranslation();
  const stats = useMainStatistics(cards);
  const tallest = Math.max(1, stats.maximumConvertedManaCostCount);
  const facts: [string, string, AnalysisChapter][] = [
    ['factLands', String(stats.totalLands), 'mana'],
    ['factAverage', formatNumber(Number(stats.averageConvertedManaCost), 2), 'curve'],
    ['factCreatures', String(stats.cardTypeCounts.creature ?? 0), 'curve'],
    ...(stats.totalUsdPrice > 0
      ? [['factPrice', formatPrice(stats.totalUsdPrice, 'usd'), 'cost'] as [string, string, AnalysisChapter]]
      : [])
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
      <div className="deck-facts-figures">
        {facts.map(([key, value, chapter]) => (
          <button
            key={key}
            type="button"
            onClick={() => onOpenChapter?.(chapter)}
            title={t('deck.factOpens', { chapter: t(ANALYSIS_CHAPTER_LABEL[chapter]) })}
          >
            <span>{t(`deck.${key}`)}</span>
            <b>{value}</b>
          </button>
        ))}
      </div>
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

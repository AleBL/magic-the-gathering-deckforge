import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { DropIcon, WarningIcon } from '../icons';
import { DeckStatistics, MANA_COLOR_TO_BASIC_LAND } from '../../utils/deckStatistics';
import { MANA_CHART_COLOR, ManaColorKey } from './chartTheme';
import { CountBarChart } from './CountBarChart';
import { formatNumber } from '../../utils/numberFormat';

interface ManaBaseOptimizerPanelProps {
  stats: DeckStatistics;
  onApplySuggestedLands?: (landCounts: Record<string, number>) => void;
}

// Inverse of the canonical color→land map, so a new basic land kind only ever
// needs to be added in deckStatistics.
const LAND_TO_MANA_COLOR: Record<string, ManaColorKey> = Object.fromEntries(
  Object.entries(MANA_COLOR_TO_BASIC_LAND).map(([color, landName]) => [landName, color as ManaColorKey])
);

export function ManaBaseOptimizerPanel({ stats, onApplySuggestedLands }: ManaBaseOptimizerPanelProps) {
  const { t } = useTranslation();

  const chartData = useMemo(
    () =>
      Object.entries(stats.suggestedBasicLandCounts)
        .filter(([, count]) => count > 0)
        .map(([landName, count]) => ({
          key: landName,
          label: t(`land.${landName.toLowerCase()}`),
          count,
          color: MANA_CHART_COLOR[LAND_TO_MANA_COLOR[landName] ?? 'C']
        })),
    [stats.suggestedBasicLandCounts, t]
  );

  return (
    <div className="space-y-4">
      <h3 className="rule-heading font-display">{t('stats.manaBaseOptimizer')}</h3>
      <p className="text-xs text-fg-muted">
        {t('stats.manaBaseExplanation', {
          target: stats.targetTotalLands,
          average: formatNumber(Number(stats.averageConvertedManaCost), 2)
        })}
      </p>
      {stats.neededBasicLands > 0 ? (
        <>
          {/* Current → target → delta at a glance; the chart below only shows
              HOW the added basics are split across colors. */}
          <div className="grid grid-cols-3 gap-3">
            <div className="stat-tile">
              <span className="stat-tile-label">{t('stats.currentLands')}</span>
              <span className="stat-tile-value font-display text-gilt">{stats.totalLands}</span>
            </div>
            <div className="stat-tile">
              <span className="stat-tile-label">{t('stats.targetLands')}</span>
              <span className="stat-tile-value font-display text-gilt">{stats.targetTotalLands}</span>
            </div>
            <div className="stat-tile">
              <span className="stat-tile-label">{t('stats.landsToAdd')}</span>
              <span className="stat-tile-value font-display text-gilt">+{stats.neededBasicLands}</span>
            </div>
          </div>

          {stats.removeCount > 0 ? (
            <div className="p-3 bg-warning-soft border border-warning/40 rounded-xl flex items-start gap-2.5 mt-2 animate-fadeIn">
              <WarningIcon className="text-warning shrink-0 mt-0.5" />
              <p className="text-xs text-warning font-medium leading-relaxed">
                {t('stats.manaBaseWarning', {
                  finalSize: stats.finalDeckSize,
                  limit: stats.targetDeckLimit,
                  count: stats.removeCount
                })}
              </p>
            </div>
          ) : null}

          {chartData.length > 0 ? (
            <>
              <span className="stat-tile-label">{t('stats.suggestedDistribution')}</span>
              <CountBarChart bars={chartData} countPrefix="+" className="mt-1" />
            </>
          ) : null}

          {onApplySuggestedLands ? (
            <button
              type="button"
              onClick={() => onApplySuggestedLands(stats.suggestedBasicLandCounts)}
              className="primary-button text-xs py-1.5 px-4 mt-2 w-full justify-center shadow-sm font-semibold"
            >
              {t('stats.applySuggestedLands')}
            </button>
          ) : null}
        </>
      ) : (
        <div className="flex items-center gap-2 mt-4 text-success dark:text-success bg-success-soft p-3 rounded-lg border border-success/40">
          <DropIcon className="shrink-0" />
          <p className="text-xs font-semibold">{t('stats.landsAlreadySufficient')}</p>
        </div>
      )}
    </div>
  );
}

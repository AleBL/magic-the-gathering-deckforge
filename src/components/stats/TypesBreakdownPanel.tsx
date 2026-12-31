import { Dispatch, SetStateAction, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Engraving } from '../icons';
import { DeckStatistics, StatFilter } from '../../utils/deckStatistics';
import { CHART_SEQUENTIAL } from './chartTheme';
import { CountBarChart } from './CountBarChart';
import { ChartFrame, ChartSkeleton, useChartReady } from './ChartPrimitives';
import EmptyState from '../ui/EmptyState';

interface TypesBreakdownPanelProps {
  stats: DeckStatistics;
  activeFilter: StatFilter | null;
  setActiveFilter: Dispatch<SetStateAction<StatFilter | null>>;
}

/** Fixed type key order. */
const TYPE_KEYS = [
  'creature',
  'instant',
  'sorcery',
  'enchantment',
  'artifact',
  'planeswalker',
  'battle',
  'land'
] as const;

export function TypesBreakdownPanel({ stats, activeFilter, setActiveFilter }: TypesBreakdownPanelProps) {
  const { t } = useTranslation();

  const chartData = useMemo(
    () =>
      // One ink for every bar, as in the mana curve: each bar is already named on its axis, and
      // blue, red and green read as mana here.
      TYPE_KEYS.map((typeKey) => ({
        key: typeKey,
        label: t(`search.${typeKey}`),
        count: stats.cardTypeCounts[typeKey] || 0,
        color: CHART_SEQUENTIAL[3]
      })).filter((d) => d.count > 0),
    [stats.cardTypeCounts, t]
  );
  const ready = useChartReady([chartData]);

  return (
    <div className="space-y-4 min-w-0">
      <h3 className="rule-heading font-display">{t('stats.typesBreakdown')}</h3>

      {!ready ? (
        <ChartSkeleton height="h-40" />
      ) : chartData.length === 0 ? (
        <ChartFrame height="h-32" className="flex items-center justify-center">
          <EmptyState icon={<Engraving name="pile" />} title={t('stats.noTypeData')} />
        </ChartFrame>
      ) : (
        <CountBarChart
          bars={chartData}
          selectedKey={activeFilter?.type === 'type' ? activeFilter.value : undefined}
          onSelect={(typeKey) =>
            setActiveFilter((prev) =>
              prev?.type === 'type' && prev.value === typeKey ? null : { type: 'type', value: typeKey }
            )
          }
        />
      )}
    </div>
  );
}

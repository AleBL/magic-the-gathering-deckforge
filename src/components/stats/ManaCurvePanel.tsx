import { CSSProperties, Dispatch, SetStateAction, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  BarRectangleItem,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis
} from 'recharts';
import { LuChartColumn } from 'react-icons/lu';
import { DeckStatistics, StatFilter } from '../../utils/deckStatistics';
import { CHART_SEQUENTIAL, CHART_TICK_STYLE, CHART_VALUE_STYLE, useChartMotion } from './chartTheme';
import { ChartFrame, ChartSkeleton, ChartTooltip, useChartReady } from './ChartPrimitives';
import EmptyState from '../ui/EmptyState';
import { formatNumber } from '../../utils/numberFormat';

interface ManaCurvePanelProps {
  stats: DeckStatistics;
  activeFilter: StatFilter | null;
  setActiveFilter: Dispatch<SetStateAction<StatFilter | null>>;
}

const PARTS = [
  { key: 'creatures', color: CHART_SEQUENTIAL[3], label: 'stats.curveCreatures' },
  { key: 'others', color: CHART_SEQUENTIAL[1], label: 'stats.curveOthers' }
] as const;

export function ManaCurvePanel({ stats, activeFilter, setActiveFilter }: ManaCurvePanelProps) {
  const { t } = useTranslation();
  const motion = useChartMotion();

  const chartData = useMemo(
    () =>
      Object.entries(stats.convertedManaCostCounts).map(([cmc, count]) => {
        const creatures = stats.creatureManaCostCounts[cmc] ?? 0;
        return { cmc, count, creatures, others: count - creatures };
      }),
    [stats.convertedManaCostCounts, stats.creatureManaCostCounts]
  );
  const totalSpells = chartData.reduce((sum, d) => sum + d.count, 0);
  const average = Number(stats.averageConvertedManaCost);
  const ready = useChartReady([chartData]);

  return (
    <div className="space-y-4 min-w-0">
      <h4 className="rule-heading font-display">{t('stats.manaCurve')}</h4>

      {!ready ? (
        <ChartSkeleton height="h-64 sm:h-72" />
      ) : totalSpells === 0 ? (
        <ChartFrame height="h-64 sm:h-72" className="flex items-center justify-center">
          <EmptyState icon={<LuChartColumn />} title={t('stats.noCurveData')} />
        </ChartFrame>
      ) : (
        <ChartFrame height="h-64 sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 24, right: 4, left: 4, bottom: 22 }} barCategoryGap="20%">
              <XAxis dataKey="cmc" tick={CHART_TICK_STYLE} tickLine={false} axisLine={false} />
              <YAxis hide />
              <RechartsTooltip
                cursor={{ fill: 'var(--chart-grid)', opacity: 0.4 }}
                content={({ active, payload }) => {
                  const d = payload?.[0]?.payload as (typeof chartData)[number] | undefined;
                  if (!d) return null;
                  return (
                    <ChartTooltip
                      active={active}
                      title={`${t('stats.manaCurve')} ${d.cmc}`}
                      rows={PARTS.map(({ key, color, label }) => ({
                        key,
                        label: t(label),
                        value: d[key],
                        swatch: color
                      }))}
                    />
                  );
                }}
              />
              {PARTS.map(({ key, color }) => (
                <Bar
                  {...motion}
                  key={key}
                  dataKey={key}
                  stackId="curve"
                  maxBarSize={44}
                  fill={color}
                  stroke="var(--color-surface-1)"
                  strokeWidth={1}
                  onClick={(data: BarRectangleItem) => {
                    const cmc = (data.payload as { cmc?: string } | undefined)?.cmc ?? '';
                    setActiveFilter((prev) =>
                      prev?.type === 'cmc' && prev.value === cmc ? null : { type: 'cmc', value: cmc }
                    );
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.cmc}
                      fillOpacity={activeFilter?.type === 'cmc' && activeFilter.value !== entry.cmc ? 0.35 : 1}
                    />
                  ))}
                  {key === 'others' ? (
                    <LabelList
                      dataKey="count"
                      position="top"
                      {...CHART_VALUE_STYLE}
                      formatter={(value) => (value ? value : '')}
                    />
                  ) : null}
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
          {/* The average under the axis, where it falls between two costs. */}
          <p
            className="curve-average"
            title={t('stats.averageCmc')}
            style={{ '--at': Math.min(average, 7) } as CSSProperties}
          >
            <span className="sr-only">{t('stats.averageCmc')}: </span>
            <span aria-hidden="true">{t('stats.average')} </span>
            <strong>{formatNumber(average, 2)}</strong>
          </p>
        </ChartFrame>
      )}

      <div className="curve-key">
        {PARTS.map(({ key, color, label }) => (
          <span key={key}>
            <span className="curve-swatch" style={{ background: color }} />
            {t(label)} <strong>{chartData.reduce((sum, entry) => sum + entry[key], 0)}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}

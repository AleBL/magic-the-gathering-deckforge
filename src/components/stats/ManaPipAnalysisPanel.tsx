import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis
} from 'recharts';
import { LuDroplet } from 'react-icons/lu';
import { getSymbolUrl, parseTextWithSymbols } from '../../utils/symbolHelper';
import { DeckStatistics, MANA_COLORS } from '../../utils/deckStatistics';
import { ColorLabel } from './colorLabels';
import {
  CHART_BAR_RADIUS_HORIZONTAL,
  CHART_GRID_PROPS,
  CHART_SEQUENTIAL,
  CHART_TICK_STYLE,
  CHART_VALUE_STYLE,
  MANA_CHART_COLOR,
  ManaColorKey,
  useChartMotion
} from './chartTheme';
import { ChartFrame, ChartLegend, ChartSkeleton, ChartTooltip, useChartReady } from './ChartPrimitives';
import EmptyState from '../ui/EmptyState';

interface ManaPipAnalysisPanelProps {
  stats: DeckStatistics;
  colorLabels: Record<string, ColorLabel>;
}

// WUBRG plus true colorless ({C}) — rows only render for colors present in the deck.
const MANA_COLOR_ORDER = MANA_COLORS;
const LANDS_COLOR = CHART_SEQUENTIAL[3];

interface ManaTickProps {
  x?: string | number;
  y?: string | number;
  payload?: { value: string };
  colorLabels: Record<string, ColorLabel>;
}

function ManaSvgTick({ x = 0, y = 0, payload, colorLabels }: ManaTickProps) {
  if (!payload?.value) return null;
  const symbol = `{${payload.value}}`;
  const url = getSymbolUrl(symbol);
  const size = 20;
  const nx = Number(x);
  const ny = Number(y);
  return (
    <image
      href={url}
      x={nx - size}
      y={ny - size / 2}
      width={size}
      height={size}
      role="img"
      aria-label={colorLabels[payload.value]?.name}
    />
  );
}

export function ManaPipAnalysisPanel({ stats, colorLabels }: ManaPipAnalysisPanelProps) {
  const { t } = useTranslation();
  const motion = useChartMotion();

  const chartData = useMemo(
    () =>
      MANA_COLOR_ORDER.map((color) => ({
        color,
        pips: stats.manaColorSymbolCounts[color] || 0,
        lands: stats.landColorCounts[color] || 0
      })).filter((d) => d.pips > 0 || d.lands > 0),
    [stats.manaColorSymbolCounts, stats.landColorCounts]
  );
  const pipColors = chartData.filter((d) => d.pips > 0).map((d) => MANA_CHART_COLOR[d.color]);
  const ready = useChartReady([chartData]);
  const rowHeight = Math.max(chartData.length, 1) * 60 + 48;

  return (
    <div className="space-y-4">
      <h4 className="rule-heading font-display">{t('stats.manaPipAnalysis')}</h4>
      <p className="text-xs text-fg-muted">{t('stats.manaPipAnalysisDesc')}</p>

      {!ready ? (
        <ChartSkeleton height="h-40" />
      ) : chartData.length === 0 ? (
        <ChartFrame height="h-32" className="flex items-center justify-center">
          <EmptyState icon={<LuDroplet />} title={t('stats.noPipData')} />
        </ChartFrame>
      ) : (
        <>
          <ChartFrame style={{ height: rowHeight }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 8, right: 28, left: 4, bottom: 8 }}
                barCategoryGap="28%"
                barGap={2}
              >
                <CartesianGrid {...CHART_GRID_PROPS} horizontal={false} />
                <XAxis type="number" tick={CHART_TICK_STYLE} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="color"
                  tick={(props) => <ManaSvgTick {...props} colorLabels={colorLabels} />}
                  tickLine={false}
                  axisLine={false}
                  width={28}
                  // Every row keeps its symbol; recharts' default interval left the shorter rows without one.
                  interval={0}
                />
                <RechartsTooltip
                  cursor={{ fill: 'var(--chart-grid)', opacity: 0.4 }}
                  content={({ active, payload, label }) => {
                    if (!payload || payload.length === 0) return null;
                    return (
                      <ChartTooltip
                        active={active}
                        title={
                          <>
                            <span className="flex items-center">{parseTextWithSymbols(`{${label}}`)}</span>
                            {colorLabels[label as string]?.name}
                          </>
                        }
                        rows={[
                          {
                            key: 'pips',
                            label: t('stats.pipsNeeded'),
                            value: payload.find((p) => p.dataKey === 'pips')?.value as number,
                            swatch: MANA_CHART_COLOR[label as ManaColorKey]
                          },
                          {
                            key: 'lands',
                            label: t('stats.landsAvailable'),
                            value: payload.find((p) => p.dataKey === 'lands')?.value as number,
                            swatch: LANDS_COLOR
                          }
                        ]}
                      />
                    );
                  }}
                />
                <Bar {...motion} dataKey="pips" radius={CHART_BAR_RADIUS_HORIZONTAL} maxBarSize={16}>
                  {chartData.map((entry) => (
                    <Cell key={entry.color} fill={MANA_CHART_COLOR[entry.color]} />
                  ))}
                  <LabelList dataKey="pips" position="right" {...CHART_VALUE_STYLE} />
                </Bar>
                <Bar
                  {...motion}
                  dataKey="lands"
                  radius={CHART_BAR_RADIUS_HORIZONTAL}
                  maxBarSize={16}
                  fill={LANDS_COLOR}
                >
                  <LabelList dataKey="lands" position="right" {...CHART_VALUE_STYLE} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
          <ChartLegend
            items={[
              {
                key: 'pips',
                label: t('stats.pipsNeeded'),
                swatch: pipColors.length > 0 ? pipColors : MANA_CHART_COLOR.C
              },
              { key: 'lands', label: t('stats.landsAvailable'), swatch: LANDS_COLOR }
            ]}
          />
        </>
      )}
    </div>
  );
}

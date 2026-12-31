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
import { ChartFrame, ChartTooltip } from './ChartPrimitives';
import { CHART_BAR_RADIUS_HORIZONTAL, CHART_TICK_STYLE, CHART_VALUE_STYLE, useChartMotion } from './chartTheme';

interface CountBar {
  key: string;
  label: string;
  count: number;
  color: string;
}

interface CountBarChartProps {
  bars: CountBar[];
  /** Written before each count, as in "+3". */
  countPrefix?: string;
  onSelect?: (key: string) => void;
  /** The chosen bar: the others fade. */
  selectedKey?: string | number;
  className?: string;
}

/** Named counts of cards as horizontal bars, one row each. */
export function CountBarChart({ bars, countPrefix = '', onSelect, selectedKey, className }: CountBarChartProps) {
  const { t } = useTranslation();
  const motion = useChartMotion();

  return (
    <ChartFrame style={{ height: Math.max(bars.length, 1) * 32 + 16 }} className={className}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={bars}
          layout="vertical"
          margin={{ top: 4, right: countPrefix ? 40 : 36, left: 4, bottom: 4 }}
          barCategoryGap="24%"
        >
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="label"
            tick={CHART_TICK_STYLE}
            tickLine={false}
            axisLine={false}
            width="auto"
          />
          <RechartsTooltip
            cursor={{ fill: 'var(--chart-grid)', opacity: 0.4 }}
            content={({ active, payload }) => {
              const bar = payload?.[0]?.payload as CountBar | undefined;
              if (!bar) return null;
              return (
                <ChartTooltip
                  active={active}
                  title={bar.label}
                  rows={[{ key: 'count', label: t('common.cards'), value: bar.count, swatch: bar.color }]}
                />
              );
            }}
          />
          <Bar
            {...motion}
            dataKey="count"
            radius={CHART_BAR_RADIUS_HORIZONTAL}
            maxBarSize={20}
            onClick={onSelect && ((bar: BarRectangleItem) => onSelect((bar.payload as CountBar).key))}
            style={onSelect && { cursor: 'pointer' }}
          >
            {bars.map(({ key, color }) => (
              <Cell key={key} fill={color} fillOpacity={selectedKey !== undefined && selectedKey !== key ? 0.35 : 1} />
            ))}
            <LabelList
              dataKey="count"
              position="right"
              {...CHART_VALUE_STYLE}
              formatter={(count) => `${countPrefix}${count}`}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

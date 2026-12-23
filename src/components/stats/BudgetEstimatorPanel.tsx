import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from 'recharts';
import { LuStar } from 'react-icons/lu';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { DeckStatistics } from '../../utils/deckStatistics';
import { planBudgetCuts } from '../../utils/budgetPlanner';
import { STORAGE_KEYS } from '../../constants/storage';
import {
  CHART_BAR_RADIUS_HORIZONTAL,
  CHART_SEQUENTIAL,
  CHART_TICK_STYLE,
  CHART_VALUE_STYLE,
  useChartMotion
} from './chartTheme';
import { ChartFrame, ChartSkeleton, ChartTooltip, useChartReady } from './ChartPrimitives';
import { formatPrice } from '../../utils/numberFormat';

interface BudgetEstimatorPanelProps {
  stats: DeckStatistics;
}

const BAR_COLOR = CHART_SEQUENTIAL[2];
const BUDGET_TARGET_KEY = STORAGE_KEYS.budgetTarget;

export function BudgetEstimatorPanel({ stats }: BudgetEstimatorPanelProps) {
  const { t } = useTranslation();
  const motion = useChartMotion();
  const isMobile = useMediaQuery('(max-width: 639px)');

  const chartData = useMemo(
    () =>
      stats.mostExpensiveCards.map((card) => ({
        id: card.id,
        name: card.printed_name || card.name,
        price: parseFloat(card.prices?.usd || '0')
      })),
    [stats.mostExpensiveCards]
  );
  const ready = useChartReady([chartData]);
  const rowHeight = Math.max(chartData.length, 1) * 32 + 16;

  const [budgetTarget, setBudgetTarget] = useState<string>(() => localStorage.getItem(BUDGET_TARGET_KEY) || '');
  const targetNum = parseFloat(budgetTarget) || 0;
  const plan = useMemo(
    () => planBudgetCuts(chartData, stats.totalUsdPrice, targetNum),
    [chartData, stats.totalUsdPrice, targetNum]
  );

  const handleTargetChange = (value: string) => {
    setBudgetTarget(value);
    if (value) localStorage.setItem(BUDGET_TARGET_KEY, value);
    else localStorage.removeItem(BUDGET_TARGET_KEY);
  };

  return (
    <div className="space-y-4">
      <h4 className="rule-heading font-display">{t('stats.budgetEstimator')}</h4>

      <div className="grid grid-cols-2 gap-4">
        <div className="stat-tile">
          <span className="stat-tile-label">{t('stats.totalUsd')}</span>
          <span className="stat-tile-value font-display text-gilt">{formatPrice(stats.totalUsdPrice, 'usd')}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile-label">{t('stats.totalEur')}</span>
          <span className="stat-tile-value font-display text-gilt">{formatPrice(stats.totalEurPrice, 'eur')}</span>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="budget-target" className="text-xs font-semibold text-fg-muted block">
          {t('stats.budgetTarget')}
        </label>
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold text-fg-muted">$</span>
          <input
            id="budget-target"
            type="number"
            min="0"
            inputMode="decimal"
            value={budgetTarget}
            onChange={(e) => handleTargetChange(e.target.value)}
            placeholder={t('stats.budgetTargetPlaceholder')}
            className="w-24 min-h-11 sm:min-h-0 px-2 py-1 rounded-lg border border-line bg-surface-1 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-focus"
          />
        </div>
        {targetNum > 0 &&
          (plan.overBy > 0 ? (
            <div className="space-y-1.5 p-2.5 rounded-lg bg-danger-soft border border-danger/40">
              <span className="text-xs font-semibold text-danger block">
                {t('stats.overBudgetBy', { amount: formatPrice(plan.overBy, 'usd') })}
              </span>
              <span className="text-xs font-semibold text-fg-muted block">{t('stats.cutSuggestions')}</span>
              <ul className="space-y-1">
                {plan.cuts.map((card) => (
                  <li key={card.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-fg-secondary">{card.name}</span>
                    <span className="tabular-nums font-semibold text-danger shrink-0">
                      −{formatPrice(card.price, 'usd')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <span className="text-xs font-semibold text-success">{t('stats.withinBudget')}</span>
          ))}
      </div>

      {!ready ? (
        <ChartSkeleton height="h-32" />
      ) : chartData.length > 0 ? (
        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-fg-muted flex items-center gap-1">
            <LuStar className="text-warning" />
            {t('stats.topExpensiveCards')}
          </span>
          <ChartFrame style={{ height: rowHeight }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 76, left: 4, bottom: 4 }}
                barCategoryGap="24%"
              >
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={CHART_TICK_STYLE}
                  tickLine={false}
                  axisLine={false}
                  // A name past this width wraps to a second line; it was cut at 14 letters.
                  width={isMobile ? 130 : 190}
                  interval={0}
                />
                <RechartsTooltip
                  cursor={{ fill: 'var(--chart-grid)', opacity: 0.4 }}
                  content={({ active, payload }) => {
                    const d = payload?.[0]?.payload as { name: string; price: number } | undefined;
                    if (!d) return null;
                    return (
                      <ChartTooltip
                        active={active}
                        title={d.name}
                        rows={[
                          {
                            key: 'price',
                            label: t('stats.prices'),
                            value: formatPrice(d.price, 'usd'),
                            swatch: BAR_COLOR
                          }
                        ]}
                      />
                    );
                  }}
                />
                <Bar {...motion} dataKey="price" fill={BAR_COLOR} radius={CHART_BAR_RADIUS_HORIZONTAL} maxBarSize={16}>
                  <LabelList
                    dataKey="price"
                    position="right"
                    {...CHART_VALUE_STYLE}
                    formatter={(value) => formatPrice(Number(value), 'usd')}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
        </div>
      ) : null}
    </div>
  );
}

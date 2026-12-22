import { ReactNode, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis
} from 'recharts';
import { LuCircleAlert, LuCircleCheck, LuDices, LuFish, LuInfo, LuStethoscope, LuTriangleAlert } from 'react-icons/lu';
import { Card } from '../../types/Card';
import { analyzeDeck, ConsistencyScore, DeckRecommendation, ScoreComponent } from '../../utils/deckDoctor';
import { DeckStatistics, LAND_FORMULA, landDrawProbabilities } from '../../utils/deckStatistics';
import { parseTextWithSymbols } from '../../utils/symbolHelper';
import { useColorLabels } from './colorLabels';
import {
  CHART_BAR_RADIUS_VERTICAL,
  CHART_SEQUENTIAL,
  CHART_STATUS,
  CHART_TEXT_MUTED,
  CHART_TICK_STYLE,
  CHART_VALUE_STYLE
} from './chartTheme';
import { ChartFrame, ChartSkeleton, ChartTooltip, useChartReady } from './ChartPrimitives';
import EmptyState from '../ui/EmptyState';
import { formatNumber } from '../../utils/numberFormat';

interface DeckDoctorPanelProps {
  currentDeck: Card[];
  /** Precomputed deck statistics — powers the opening-hand consistency chart. */
  stats: DeckStatistics;
}

const HAND_SIZE = 7;
// A hand with 2–5 lands is generally keepable.
const KEEPABLE_MIN = 2;
const KEEPABLE_MAX = 5;
const KEEPABLE_COLOR = CHART_SEQUENTIAL[3];
const OTHER_COLOR = CHART_TEXT_MUTED;

const percent = (value: number): string => `${Math.round(value * 100)}%`;

/**
 * Opening-hand land distribution (hypergeometric), folded into the Deck Doctor
 * so consistency lives in one place instead of a separate panel.
 */
function OpeningHandChart({ stats }: { stats: DeckStatistics }) {
  const { t } = useTranslation();
  const deckSize = stats.totalCards;
  const landCount = stats.totalLands;
  const distribution = useMemo(() => landDrawProbabilities(deckSize, landCount, HAND_SIZE), [deckSize, landCount]);

  if (distribution.length === 0 || landCount === 0) return null;

  return (
    <div>
      <span className="text-xs text-fg-secondary font-semibold mb-1.5 flex items-center gap-1.5">
        <LuDices className="text-accent" />
        {t('stats.consistency')}
      </span>
      <p className="text-xs text-fg-muted mb-2">{t('stats.consistencyDesc')}</p>
      <ChartFrame height="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={distribution} margin={{ top: 22, right: 4, left: 4, bottom: 0 }} barCategoryGap="20%">
            <XAxis dataKey="lands" tick={CHART_TICK_STYLE} tickLine={false} axisLine={false} interval={0} />
            <YAxis hide />
            <RechartsTooltip
              cursor={{ fill: 'var(--chart-grid)', opacity: 0.4 }}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as { lands: number; prob: number } | undefined;
                if (!d) return null;
                const isKeepable = d.lands >= KEEPABLE_MIN && d.lands <= KEEPABLE_MAX;
                return (
                  <ChartTooltip
                    active={active}
                    title={t('stats.nLands', { count: d.lands })}
                    rows={[
                      {
                        key: 'prob',
                        label: t('stats.percentage'),
                        value: `${(d.prob * 100).toFixed(0)}%`,
                        swatch: isKeepable ? KEEPABLE_COLOR : OTHER_COLOR
                      }
                    ]}
                  />
                );
              }}
            />
            <Bar dataKey="prob" radius={CHART_BAR_RADIUS_VERTICAL} maxBarSize={28}>
              {distribution.map((d) => {
                const isKeepable = d.lands >= KEEPABLE_MIN && d.lands <= KEEPABLE_MAX;
                return <Cell key={d.lands} fill={isKeepable ? KEEPABLE_COLOR : OTHER_COLOR} />;
              })}
              <LabelList
                dataKey="prob"
                position="top"
                {...CHART_VALUE_STYLE}
                formatter={(value) => percent(Number(value))}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
      <p className="text-xs text-fg-muted mt-1">{t('stats.consistencyBasis', { lands: landCount, total: deckSize })}</p>
    </div>
  );
}

/** Score band → gauge colour: success, then ink (not blue, which means mana), warning, danger. */
function scoreColor(total: number): string {
  // Gilt from 60 up, like the book's other figures; below that the warning colours speak.
  if (total >= 60) return 'var(--color-gilt)';
  if (total >= 40) return CHART_STATUS.warning;
  return CHART_STATUS.critical;
}

const SEVERITY_STYLE: Record<DeckRecommendation['severity'], { wrap: string; icon: ReactNode }> = {
  critical: {
    wrap: 'bg-danger-soft border-danger/40 text-danger',
    icon: <LuCircleAlert className="text-danger shrink-0 mt-0.5" />
  },
  warning: {
    wrap: 'bg-warning-soft border-warning/40 text-warning',
    icon: <LuTriangleAlert className="text-warning shrink-0 mt-0.5" />
  },
  info: {
    wrap: 'bg-accent-soft border-line-strong text-accent',
    icon: <LuInfo className="text-accent shrink-0 mt-0.5" />
  },
  good: {
    wrap: 'bg-success-soft border-success/40 text-success',
    icon: <LuCircleCheck className="text-success shrink-0 mt-0.5" />
  }
};

function StatTile({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="stat-tile">
      <span className="stat-tile-label">{label}</span>
      <span className={`stat-tile-value font-display ${tone ?? 'text-gilt'}`}>{value}</span>
    </div>
  );
}

/** One explainable row of the consistency-score breakdown. */
function ScoreBreakdownRow({ component, stats }: { component: ScoreComponent; stats: DeckStatistics }) {
  const { t } = useTranslation();
  const average = formatNumber(Number(stats.averageConvertedManaCost), 2);
  const landFormula = LAND_FORMULA[stats.targetDeckLimit];
  const pct = component.max > 0 ? component.score / component.max : 0;
  const label = t(`deckDoctor.component.${component.key}`);
  // What the deck has against what earns every point, so a low score says what to change.
  const note =
    component.key === 'manaRatio'
      ? t('deckDoctor.note.manaRatio', { lands: component.actual, ideal: component.ideal, average })
      : t(`deckDoctor.note.${component.key}`, { percent: percent(component.actual), ideal: percent(component.ideal) });

  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-medium text-fg-secondary">{label}</span>
        {/* Spelled out: a bare "0/30" next to a lands row read as "0 of 30 lands". */}
        <span className="text-fg-muted">
          {t('deckDoctor.pointsOf', { score: Math.round(component.score), max: component.max })}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-surface-3 overflow-hidden">
        <div
          className="h-full rounded-full bg-gilt transition-[width] duration-300"
          style={{ width: `${pct * 100}%` }}
        />
      </div>
      <p className="text-xs text-fg-muted mt-1">{note}</p>
      <details className="doctor-why">
        <summary>{t('deckDoctor.why')}</summary>
        <p>
          {t(`deckDoctor.whyNote.${component.key}`, {
            average,
            size: stats.targetDeckLimit,
            base: formatNumber(landFormula.base, 2),
            perMana: formatNumber(landFormula.perMana, 2)
          })}
        </p>
      </details>
    </div>
  );
}

function ScoreGauge({ score }: { score: ConsistencyScore }) {
  const { t } = useTranslation();
  const color = scoreColor(score.total);
  const data = [{ value: score.total, fill: color }];

  return (
    <div className="relative w-full h-40">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart innerRadius="72%" outerRadius="100%" data={data} startAngle={90} endAngle={-270} barSize={12}>
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar background={{ fill: 'var(--chart-grid)' }} dataKey="value" cornerRadius={8} angleAxisId={0} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="font-decor text-[46px] leading-none text-gilt">{score.total}</span>
        <span className="text-xs font-semibold" style={{ color }}>
          {t(`deckDoctor.rating.${score.rating}`)}
        </span>
      </div>
    </div>
  );
}

/** Composes a recommendation descriptor into a localized natural-language sentence. */
function useRecommendationText() {
  const { t } = useTranslation();
  const colorLabels = useColorLabels();

  return (rec: DeckRecommendation): string => {
    switch (rec.kind) {
      case 'add-lands':
        return t('deckDoctor.rec.addLands', { count: rec.count });
      case 'cut-lands':
        return t('deckDoctor.rec.cutLands', { count: rec.count });
      case 'add-source':
        return t('deckDoctor.rec.addSource', {
          low: rec.count,
          high: rec.countHigh,
          color: colorLabels[rec.color ?? 'C']?.name ?? ''
        });
      case 'curve-heavy':
        return t('deckDoctor.rec.curveHeavy', { cmc: rec.cmc });
      case 'screw-risk':
        return t('deckDoctor.rec.screwRisk', { percent: rec.percent });
      case 'flood-risk':
        return t('deckDoctor.rec.floodRisk', { percent: rec.percent });
      case 'balanced':
        return t('deckDoctor.rec.balanced');
      default:
        return '';
    }
  };
}

/**
 * Deck Doctor — synthesizes the mana-base math, a openingHands simulation and a
 * transparent consistency score into actionable, localized advice. It builds on
 * the existing statistics panels (ConsistencyPanel, ManaBaseOptimizerPanel)
 * rather than repeating their charts.
 */
export function DeckDoctorPanel({ currentDeck, stats }: DeckDoctorPanelProps) {
  const { t } = useTranslation();
  const colorLabels = useColorLabels();
  const recommendationText = useRecommendationText();

  const report = useMemo(() => analyzeDeck(currentDeck), [currentDeck]);
  const ready = useChartReady([report]);

  const { score, openingHands, landOdds, colorSources, recommendations, hasData } = report;

  return (
    <div className="md:col-span-3 space-y-4">
      <h4 className="rule-heading font-display">{t('deckDoctor.title')}</h4>
      <p className="text-xs text-fg-muted">{t('deckDoctor.desc')}</p>

      {!ready ? (
        <ChartSkeleton height="h-40" />
      ) : !hasData ? (
        <ChartFrame height="h-32" className="flex items-center justify-center">
          <EmptyState icon={<LuStethoscope />} title={t('deckDoctor.noData')} />
        </ChartFrame>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Consistency score + explainable breakdown */}
          <div className="space-y-3">
            <span className="stat-tile-label">{t('deckDoctor.consistencyScore')}</span>
            <ScoreGauge score={score} />
            <div className="space-y-3">
              {score.components.map((component) => (
                <ScoreBreakdownRow key={component.key} component={component} stats={stats} />
              ))}
            </div>
          </div>

          {/* Goldfish + land odds + color sources */}
          <div className="space-y-4">
            <div>
              <span className="text-xs text-fg-secondary block font-semibold mb-1.5 flex items-center gap-1.5">
                <LuFish className="text-accent" />
                {t('deckDoctor.openingHands')}
              </span>
              {/* Exact odds, the same numbers the advice quotes: the simulated rates drifted a few
                  points from them ("Flood 40%" beside advice saying 44%). */}
              <p className="text-xs text-fg-muted mb-2">{t('deckDoctor.handOdds')}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <StatTile label={t('deckDoctor.playableHands')} value={percent(landOdds.keepableProb)} />
                <StatTile label={t('deckDoctor.avgCurve')} value={formatNumber(openingHands.avgCurve, 1)} />
                <StatTile
                  label={t('deckDoctor.noLander')}
                  value={percent(landOdds.noLandProb)}
                  tone={landOdds.noLandProb > 0.1 ? 'text-danger' : undefined}
                />
                <StatTile
                  label={t('deckDoctor.floodRisk')}
                  value={percent(landOdds.floodProb)}
                  tone={landOdds.floodProb > 0.15 ? 'text-warning' : undefined}
                />
              </div>
            </div>

            {/* Land odds by turn — hypergeometric, on the play */}
            <div>
              <span className="text-xs text-fg-secondary block font-semibold mb-1.5">{t('deckDoctor.landOdds')}</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <StatTile
                  label={t('stats.avgLandsInHand')}
                  value={formatNumber((HAND_SIZE * stats.totalLands) / Math.max(1, stats.totalCards), 1)}
                />
                {landOdds.byTurn.map((milestone) => (
                  <StatTile
                    key={milestone.turn}
                    label={t('deckDoctor.byTurnLabel', { lands: milestone.lands, turn: milestone.turn })}
                    value={percent(milestone.prob)}
                  />
                ))}
              </div>
            </div>

            {/* Opening-hand land distribution (formerly the Consistency panel) */}
            <OpeningHandChart stats={stats} />

            {/* Color source sufficiency */}
            {colorSources.length > 0 ? (
              <div>
                <span className="text-xs text-fg-secondary block font-semibold mb-1.5">
                  {t('deckDoctor.colorSources')}
                </span>
                <div className="space-y-1.5">
                  {colorSources.map((diag) => {
                    const short = diag.deficit > 0;
                    return (
                      <div
                        key={diag.color}
                        className="flex items-center justify-between gap-2 text-xs px-2.5 py-1.5 rounded-lg bg-surface-1/70 border border-line"
                      >
                        <span className="flex items-center gap-1.5 font-semibold text-fg-secondary">
                          <span className="flex items-center">{parseTextWithSymbols(`{${diag.color}}`)}</span>
                          {colorLabels[diag.color]?.name}
                        </span>
                        <span className="flex items-center gap-3 tabular-nums">
                          <span className="text-fg-muted">
                            {t('deckDoctor.sourcesOfIdeal', { sources: diag.sources, ideal: diag.idealSources })}
                          </span>
                          <span className={short ? 'text-warning font-semibold' : 'text-success font-semibold'}>
                            {percent(diag.openingHandProb)}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Natural-language recommendations */}
          <div className="lg:col-span-2 space-y-2">
            <span className="stat-tile-label">{t('deckDoctor.recommendations')}</span>
            {recommendations.map((rec) => {
              const style = SEVERITY_STYLE[rec.severity];
              return (
                <div
                  key={rec.id}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs font-medium leading-relaxed animate-fadeIn ${style.wrap}`}
                >
                  {style.icon}
                  <p>{recommendationText(rec)}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

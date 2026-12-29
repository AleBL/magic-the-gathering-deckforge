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
import { LuCheck, LuChevronRight } from 'react-icons/lu';
import { AlertIcon, Engraving, InfoIcon, SuccessIcon, WarningIcon } from '../icons';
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
  CHART_VALUE_STYLE,
  useChartMotion
} from './chartTheme';
import { ChartFrame, ChartSkeleton, ChartTooltip, useChartReady } from './ChartPrimitives';
import EmptyState from '../ui/EmptyState';
import { ANALYSIS_CHAPTER_LABEL, AnalysisChapter } from './analysisChapters';
import { formatNumber } from '../../utils/numberFormat';

interface DeckDoctorPanelProps {
  currentDeck: Card[];
  /** Precomputed deck statistics — powers the opening-hand consistency chart. */
  stats: DeckStatistics;
  onOpenChapter: (chapter: AnalysisChapter) => void;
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
  const motion = useChartMotion();
  const deckSize = stats.librarySize;
  const landCount = stats.totalLands;
  const distribution = useMemo(() => landDrawProbabilities(deckSize, landCount, HAND_SIZE), [deckSize, landCount]);

  if (distribution.length === 0 || landCount === 0) return null;

  return (
    <div>
      <h4 className="doctor-part">{t('stats.consistency')}</h4>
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
            <Bar {...motion} dataKey="prob" radius={CHART_BAR_RADIUS_VERTICAL} maxBarSize={28}>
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

const SEVERITY_ICON: Record<DeckRecommendation['severity'], ReactNode> = {
  critical: <AlertIcon className="text-danger" aria-hidden="true" />,
  warning: <WarningIcon className="text-warning" aria-hidden="true" />,
  info: <InfoIcon className="text-accent" aria-hidden="true" />,
  good: <SuccessIcon className="text-success" aria-hidden="true" />
};

/** The chapter where each piece of advice is acted on. */
const ADVICE_CHAPTER: Record<DeckRecommendation['kind'], AnalysisChapter | null> = {
  'add-lands': 'mana',
  'cut-lands': 'mana',
  'add-source': 'mana',
  'curve-heavy': 'curve',
  'screw-risk': 'hand',
  'flood-risk': 'hand',
  balanced: null
};

/** What a figure means, in a word. The bounds are the app's own advice, not a rule of the game. */
interface Reading {
  word: 'good' | 'watch' | 'bad' | 'few' | 'many' | 'low' | 'medium' | 'high';
  level: 'good' | 'watch' | 'bad' | 'plain';
}

const verdict = (level: 'good' | 'watch' | 'bad'): Reading => ({ word: level, level });
const atLeast = (value: number, good: number, watch: number) =>
  verdict(value >= good ? 'good' : value >= watch ? 'watch' : 'bad');
const atMost = (value: number, good: number, watch: number) =>
  verdict(value <= good ? 'good' : value <= watch ? 'watch' : 'bad');
const within = (value: number, from: number, to: number): Reading =>
  value >= from && value <= to ? verdict('good') : { word: value < from ? 'few' : 'many', level: 'watch' };
/** Cheap or costly is a choice, not a fault: it gets a word and no verdict. */
const curveOf = (cost: number): Reading => ({
  word: cost < 2.3 ? 'low' : cost <= 3.3 ? 'medium' : 'high',
  level: 'plain'
});
const READING_ICON = { good: LuCheck, watch: WarningIcon, bad: WarningIcon, plain: null };

function StatReading({ reading }: { reading: Reading }) {
  const { t } = useTranslation();
  const Icon = READING_ICON[reading.level];
  return (
    <span className="reading-word" data-level={reading.level}>
      {Icon ? <Icon aria-hidden="true" /> : null}
      {t(`deckDoctor.reading.${reading.word}`)}
    </span>
  );
}

function StatTile({ label, value, tone, reading }: { label: string; value: string; tone?: string; reading?: Reading }) {
  return (
    <div className="stat-tile">
      <span className="stat-tile-label">{label}</span>
      <span className={`stat-tile-value font-display ${tone ?? 'text-gilt'}`}>{value}</span>
      {reading ? <StatReading reading={reading} /> : null}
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

function ScoreGauge({ score, isUrgent }: { score: ConsistencyScore; isUrgent: boolean }) {
  const motion = useChartMotion();
  // In the danger color whatever the grade: a gilt ring beside an urgent notice said two things at once.
  const data = [{ value: score.total, fill: isUrgent ? CHART_STATUS.critical : scoreColor(score.total) }];

  return (
    <div className="relative h-30 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart innerRadius="72%" outerRadius="100%" data={data} startAngle={90} endAngle={-270} barSize={12}>
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar
            {...motion}
            background={{ fill: 'var(--chart-grid)' }}
            dataKey="value"
            cornerRadius={8}
            angleAxisId={0}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      {/* The line beside the ring says the grade in words. */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden="true">
        <span className="font-decor text-[length:calc(2.25rem*var(--text-k))] leading-none text-gilt">
          {score.total}
        </span>
      </div>
    </div>
  );
}

/** The advice as an action and, for most, the reason behind it. */
function useAdviceText() {
  const { t } = useTranslation();
  const colorLabels = useColorLabels();

  return ({ kind, count, countHigh, color, cmc, percent: share }: DeckRecommendation) => {
    const params = { count, low: count, high: countHigh, color: colorLabels[color ?? 'C']?.name, cmc, percent: share };
    return { action: t(`deckDoctor.advice.${kind}.action`, params), why: t(`deckDoctor.advice.${kind}.why`, params) };
  };
}

/**
 * Deck Doctor: synthesizes the mana-base math, the opening-hand odds and a
 * transparent consistency score into actionable, localized advice. It builds on
 * the existing statistics panels (ConsistencyPanel, ManaBaseOptimizerPanel)
 * rather than repeating their charts.
 */
export function DeckDoctorPanel({ currentDeck, stats, onOpenChapter }: DeckDoctorPanelProps) {
  const { t } = useTranslation();
  const colorLabels = useColorLabels();
  const adviceText = useAdviceText();

  const report = useMemo(() => analyzeDeck(currentDeck), [currentDeck]);
  const ready = useChartReady([report]);

  const averageCost = Number(stats.averageConvertedManaCost);
  const { score, landOdds, colorSources, recommendations, hasData } = report;
  const urgent = recommendations.filter(({ severity }) => severity === 'critical');
  const landScore = score.components.find(({ key }) => key === 'manaRatio');
  const landPoints = landScore ? Math.round(landScore.max - landScore.score) : 0;

  return (
    <div className="md:col-span-3 space-y-4">
      {!ready ? (
        <ChartSkeleton height="h-40" />
      ) : !hasData ? (
        <EmptyState icon={<Engraving name="flask" />} title={t('deckDoctor.noData')} />
      ) : (
        <>
          {/* What to do comes before the numbers it is read from, the grade beside it. */}
          <section className="doctor-verdict" aria-labelledby="doctor-verdict-title">
            <ScoreGauge score={score} isUrgent={urgent.length > 0} />
            <div>
              <h3 id="doctor-verdict-title" className="font-display text-xl text-fg sm:text-2xl">
                {urgent.length > 0
                  ? t('deckDoctor.urgentFixes', { count: urgent.length })
                  : t(`deckDoctor.rating.${score.rating}`)}
              </h3>
              <p className="text-base text-fg-secondary">
                {urgent.some(({ kind }) => kind === 'add-lands')
                  ? t('deckDoctor.gradeShortOfLands', { total: score.total, points: landPoints })
                  : t('deckDoctor.grade', { total: score.total })}
              </p>
            </div>
            <ul className="advice-list">
              {recommendations.map((rec) => {
                const { action, why } = adviceText(rec);
                const chapter = ADVICE_CHAPTER[rec.kind];
                return (
                  <li key={rec.id}>
                    {SEVERITY_ICON[rec.severity]}
                    <p>
                      <strong>{action}</strong> {why}
                    </p>
                    {chapter ? (
                      <button type="button" className="advice-link" onClick={() => onOpenChapter(chapter)}>
                        {t(ANALYSIS_CHAPTER_LABEL[chapter])}
                        <LuChevronRight aria-hidden="true" />
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-6">
            {/* Consistency score + explainable breakdown */}
            <div className="space-y-3">
              <h3 className="rule-heading font-display">{t('deckDoctor.consistencyScore')}</h3>
              <div className="space-y-3">
                {score.components.map((component) => (
                  <ScoreBreakdownRow key={component.key} component={component} stats={stats} />
                ))}
              </div>
            </div>

            {/* Goldfish + land odds + color sources */}
            <div className="space-y-4">
              <div>
                <h3 className="rule-heading font-display mb-2">{t('deckDoctor.openingHands')}</h3>
                <p className="text-xs text-fg-muted mb-2">{t('deckDoctor.handOdds')}</p>
                <div className="stat-tile-grid">
                  <StatTile
                    label={t('deckDoctor.playableHands')}
                    value={percent(landOdds.keepableProb)}
                    reading={atLeast(landOdds.keepableProb, 0.75, 0.6)}
                  />
                  <StatTile
                    label={t('deckDoctor.avgCurve')}
                    value={formatNumber(averageCost, 1)}
                    reading={curveOf(averageCost)}
                  />
                  <StatTile
                    label={t('deckDoctor.noLander')}
                    value={percent(landOdds.noLandProb)}
                    tone={landOdds.noLandProb > 0.1 ? 'text-danger' : undefined}
                    reading={atMost(landOdds.noLandProb, 0.05, 0.1)}
                  />
                  <StatTile
                    label={t('deckDoctor.floodRisk')}
                    value={percent(landOdds.floodProb)}
                    tone={landOdds.floodProb > 0.15 ? 'text-warning' : undefined}
                    reading={atMost(landOdds.floodProb, 0.15, 0.25)}
                  />
                </div>
              </div>

              {/* Land odds by turn — hypergeometric, on the play */}
              <div>
                <h4 className="doctor-part">{t('deckDoctor.landOdds')}</h4>
                <div className="stat-tile-grid">
                  <StatTile
                    label={t('stats.avgLandsInHand')}
                    value={formatNumber(landOdds.expectedLands, 1)}
                    reading={within(landOdds.expectedLands, 2.3, 3.5)}
                  />
                  {landOdds.byTurn.map((milestone) => (
                    <StatTile
                      key={milestone.turn}
                      label={t('deckDoctor.byTurnLabel', { lands: milestone.lands, turn: milestone.turn })}
                      value={percent(milestone.prob)}
                      reading={atLeast(milestone.prob, 0.8, 0.65)}
                    />
                  ))}
                </div>
              </div>

              {/* Opening-hand land distribution (formerly the Consistency panel) */}
              <OpeningHandChart stats={stats} />

              {/* Color source sufficiency */}
              {colorSources.length > 0 ? (
                <div>
                  <h4 className="doctor-part">{t('deckDoctor.colorSources')}</h4>
                  <div>
                    {colorSources.map((diag) => {
                      const short = diag.deficit > 0;
                      return (
                        <div
                          key={diag.color}
                          className="flex items-center justify-between gap-2 border-t border-line py-2 text-sm"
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
          </div>
        </>
      )}
    </div>
  );
}

import { describe, expect, it } from 'vitest';
import { analyzeDeck, buildRecommendations, computeConsistencyScore, diagnoseColorSources } from '../deckDoctor';
import { computeDeckStatistics } from '../deckStatistics';
import { makeCard } from '../../test/factories';
import { Card } from '../../types/Card';

const spell = (mana_cost: string, overrides: Partial<Card> = {}): Card =>
  makeCard({ type_line: 'Creature — Test', mana_cost, cmc: 1, colors: [], color_identity: [], ...overrides });

const spells = (n: number, mana_cost: string, overrides: Partial<Card> = {}): Card[] =>
  Array.from({ length: n }, (_, i) => spell(mana_cost, { name: `Spell ${mana_cost} ${i}`, ...overrides }));

const basicLand = (name: string, n = 1): Card[] =>
  Array.from({ length: n }, (_, i) =>
    makeCard({
      id: `${name}-${i}`,
      name,
      printed_name: name,
      type_line: `Basic Land — ${name}`,
      mana_cost: '',
      cmc: 0,
      colors: [],
      color_identity: []
    })
  );

/** A tuned mono-red 60: 38 one-drops + 22 Mountains. */
const monoRed60 = (): Card[] => [...spells(38, '{R}'), ...basicLand('Mountain', 22)];

describe('diagnoseColorSources', () => {
  it('only reports colors the deck actually demands', () => {
    const stats = computeDeckStatistics([...spells(12, '{R}'), ...basicLand('Mountain', 8), ...basicLand('Island', 5)]);
    const diag = diagnoseColorSources(stats);
    expect(diag.map((d) => d.color)).toEqual(['R']);
  });

  it('counts pips and sources and flags a deficit', () => {
    // Heavy green demand, almost no green sources.
    const stats = computeDeckStatistics([...spells(30, '{G}{G}'), ...basicLand('Forest', 3)]);
    const green = diagnoseColorSources(stats).find((d) => d.color === 'G');
    expect(green?.pips).toBe(60);
    expect(green?.sources).toBe(3);
    expect(green?.deficit).toBeGreaterThan(0);
    expect(green?.openingHandProb).toBeGreaterThan(0);
    expect(green?.openingHandProb).toBeLessThan(0.7);
  });

  it('shows no deficit when sources comfortably cover the pips', () => {
    const stats = computeDeckStatistics([...spells(12, '{R}'), ...basicLand('Mountain', 22)]);
    const red = diagnoseColorSources(stats).find((d) => d.color === 'R');
    expect(red?.deficit).toBe(0);
    expect(red?.openingHandProb).toBeGreaterThan(0.9);
  });
});

describe('computeConsistencyScore', () => {
  it('scores a well-tuned mono-color deck highly', () => {
    const stats = computeDeckStatistics(monoRed60());
    const score = computeConsistencyScore(stats, diagnoseColorSources(stats));
    expect(score.total).toBeGreaterThanOrEqual(80);
    expect(score.rating).toBe('excellent');
    expect(score.components).toHaveLength(3);
  });

  it('scores a landless deck poorly', () => {
    const stats = computeDeckStatistics(spells(60, '{R}'));
    const score = computeConsistencyScore(stats, diagnoseColorSources(stats));
    expect(score.total).toBeLessThan(40);
    expect(score.rating).toBe('poor');
  });

  it('keeps the total within 0–100 and equal to the sum of components', () => {
    const stats = computeDeckStatistics([
      ...spells(20, '{W}{U}'),
      ...basicLand('Plains', 8),
      ...basicLand('Island', 8)
    ]);
    const score = computeConsistencyScore(stats, diagnoseColorSources(stats));
    expect(score.total).toBeGreaterThanOrEqual(0);
    expect(score.total).toBeLessThanOrEqual(100);
    const summed = Math.round(score.components.reduce((sum, c) => sum + c.score, 0));
    expect(score.total).toBe(summed);
    score.components.forEach((c) => {
      expect(c.score).toBeGreaterThanOrEqual(0);
      expect(c.score).toBeLessThanOrEqual(c.max);
    });
  });
});

describe('buildRecommendations', () => {
  it('recommends adding lands when the mana base is light', () => {
    const stats = computeDeckStatistics(spells(30, '{R}')); // 0 lands, target 20
    const recs = buildRecommendations(stats, diagnoseColorSources(stats), 1, 0);
    const addLands = recs.find((r) => r.kind === 'add-lands');
    expect(addLands).toBeDefined();
    expect(addLands?.count).toBeGreaterThan(0);
  });

  it('recommends cutting lands when there are far too many', () => {
    const stats = computeDeckStatistics([...spells(10, '{R}'), ...basicLand('Mountain', 30)]);
    const recs = buildRecommendations(stats, diagnoseColorSources(stats), 0, 0.5);
    expect(recs.some((r) => r.kind === 'cut-lands')).toBe(true);
  });

  it('recommends adding sources of an under-supported color', () => {
    const stats = computeDeckStatistics([...spells(30, '{G}{G}'), ...basicLand('Forest', 2)]);
    const recs = buildRecommendations(stats, diagnoseColorSources(stats), 0.1, 0);
    const addSource = recs.find((r) => r.kind === 'add-source' && r.color === 'G');
    expect(addSource).toBeDefined();
    expect(addSource?.countHigh).toBe((addSource?.count ?? 0) + 1);
  });

  it('flags a heavy top-end curve slot', () => {
    const stats = computeDeckStatistics([...spells(20, '{4}{R}', { cmc: 5 }), ...basicLand('Mountain', 16)]);
    const recs = buildRecommendations(stats, diagnoseColorSources(stats), 0, 0);
    const heavy = recs.find((r) => r.kind === 'curve-heavy');
    expect(heavy?.cmc).toBe(5);
  });

  it('raises screw and flood risks from the passed probabilities', () => {
    const stats = computeDeckStatistics(monoRed60());
    const recs = buildRecommendations(stats, diagnoseColorSources(stats), 0.3, 0.25);
    expect(recs.some((r) => r.kind === 'screw-risk' && r.percent === 30)).toBe(true);
    expect(recs.some((r) => r.kind === 'flood-risk' && r.percent === 25)).toBe(true);
  });

  it('returns a single balanced note for a healthy deck', () => {
    const stats = computeDeckStatistics(monoRed60());
    const recs = buildRecommendations(stats, diagnoseColorSources(stats), 0.1, 0.05);
    expect(recs).toHaveLength(1);
    expect(recs[0].kind).toBe('balanced');
    expect(recs[0].severity).toBe('good');
  });

  it('ranks critical recommendations ahead of warnings and info', () => {
    const stats = computeDeckStatistics(spells(30, '{G}{G}')); // no lands, heavy demand
    const recs = buildRecommendations(stats, diagnoseColorSources(stats), 0.4, 0);
    const severities = recs.map((r) => r.severity);
    const order = { critical: 0, warning: 1, info: 2, good: 3 } as const;
    for (let i = 1; i < severities.length; i++) {
      expect(order[severities[i]]).toBeGreaterThanOrEqual(order[severities[i - 1]]);
    }
  });
});

describe('analyzeDeck', () => {
  it('marks hasData false for a trivially small deck', () => {
    expect(analyzeDeck(spells(3, '{R}')).hasData).toBe(false);
  });

  it('ties the pieces together for a real deck', () => {
    const report = analyzeDeck(monoRed60());
    expect(report.hasData).toBe(true);
    expect(report.score.total).toBeGreaterThan(0);
    expect(report.landOdds.keepableProb).toBeGreaterThan(0);
    expect(report.colorSources.some((c) => c.color === 'R')).toBe(true);
    expect(report.recommendations.length).toBeGreaterThan(0);
  });
});

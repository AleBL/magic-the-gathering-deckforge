import { describe, expect, it } from 'vitest';
import { bySeats, matchSummary, matchupTable } from '../matchStats';
import type { MatchRecord, MatchResult } from '../../types/Deck';

let id = 0;
const game = (result: MatchResult, opponent: string, onPlay = true): MatchRecord => ({
  id: String((id += 1)),
  deckId: 'd1',
  result,
  opponent,
  onPlay,
  playedAt: '2026-01-01'
});

describe('matchStats', () => {
  it('counts the win rate over decided games only', () => {
    const { overall } = matchSummary([game('win', 'A'), game('loss', 'A'), game('draw', 'B'), game('win', 'B')]);
    expect(overall).toMatchObject({ wins: 2, losses: 1, draws: 1, games: 4 });
    expect(overall.winRate).toBeCloseTo(2 / 3);
  });

  it('has no win rate before a decided game', () => {
    expect(matchSummary([game('draw', 'A')]).overall.winRate).toBeNull();
    expect(matchSummary([]).overall.winRate).toBeNull();
  });

  it('splits on the play from on the draw', () => {
    const { onPlay, onDraw } = matchSummary([game('win', 'A', true), game('loss', 'A', false)]);
    expect(onPlay.winRate).toBe(1);
    expect(onDraw.winRate).toBe(0);
  });

  it('groups matchups without regard to case, most played first', () => {
    const rows = matchupTable([game('win', 'Mono-red'), game('loss', 'mono-red'), game('win', 'Control')]);
    expect(rows.map((row) => [row.opponent, row.games])).toEqual([
      ['Mono-red', 2],
      ['Control', 1]
    ]);
  });

  it('counts a table once against each deck at it, and once against two of the same', () => {
    const table = { ...game('win', 'Elves, Burn'), opponents: ['Elves', 'Burn'] };
    const twins = { ...game('loss', 'Elves, elves'), opponents: ['Elves', 'elves'] };
    expect(matchupTable([table, twins]).map(({ opponent, games, wins }) => [opponent, games, wins])).toEqual([
      ['Elves', 2, 1],
      ['Burn', 1, 1]
    ]);
  });

  it('splits the record by table size, a game with nobody named being one on one', () => {
    const table = { ...game('win', 'A, B, C'), opponents: ['A', 'B', 'C'] };
    const rows = bySeats([table, { ...game('loss', ''), opponents: [] }, game('win', 'A')]);
    expect(rows.map(({ seats, games, winRate }) => [seats, games, winRate])).toEqual([
      [2, 2, 0.5],
      [4, 1, 1]
    ]);
  });
});

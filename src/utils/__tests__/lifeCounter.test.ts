import { describe, expect, it } from 'vitest';
import {
  adjust,
  adjustCommanderDamage,
  HISTORY_LENGTH,
  isGameInProgress,
  isOut,
  isTableGame,
  newGame,
  renamePlayer,
  withLifeHistory
} from '../lifeCounter';

const game = () => newGame(4, 40, (index) => `Player ${index + 1}`);

describe('lifeCounter', () => {
  it('starts every player at the chosen life with clean counters', () => {
    const table = game();
    expect(table.players).toHaveLength(4);
    expect(table.players.every((player) => player.life === 40 && player.poison === 0)).toBe(true);
  });

  it('lets life go below zero but keeps poison and energy at zero or more', () => {
    let table = adjust(game(), 0, 'life', -45);
    table = adjust(table, 0, 'poison', -1);
    expect(table.players[0].life).toBe(-5);
    expect(table.players[0].poison).toBe(0);
  });

  it('charges commander damage to life as well', () => {
    const table = adjustCommanderDamage(game(), 1, 0, 7);
    expect(table.players[1].commanderDamage[0]).toBe(7);
    expect(table.players[1].life).toBe(33);
    const undone = adjustCommanderDamage(table, 1, 0, -10);
    expect(undone.players[1].commanderDamage[0]).toBe(0);
    expect(undone.players[1].life).toBe(40);
  });

  it('marks a player out at zero life, ten poison or 21 from one commander', () => {
    const base = game();
    expect(isOut(adjust(base, 0, 'life', -40).players[0])).toBe(true);
    expect(isOut(adjust(base, 0, 'poison', 10).players[0])).toBe(true);
    expect(isOut(adjustCommanderDamage(base, 0, 2, 21).players[0])).toBe(true);
    expect(isOut(base.players[0])).toBe(false);
  });

  it('recognises a stored game and rejects anything else', () => {
    expect(isTableGame(game())).toBe(true);
    expect(isTableGame({ players: 'x' })).toBe(false);
    expect(isTableGame(null)).toBe(false);
  });

  // Changing players or starting life mid-game wipes the totals, so the counter asks first.
  it('treats a game as in progress once any counter has moved', () => {
    expect(isGameInProgress(game())).toBe(false);
    expect(isGameInProgress(adjust(game(), 2, 'life', -1))).toBe(true);
    expect(isGameInProgress(adjust(game(), 0, 'poison', 1))).toBe(true);
    expect(isGameInProgress(adjust(game(), 1, 'energy', 1))).toBe(true);
    expect(isGameInProgress(adjustCommanderDamage(game(), 0, 1, 1))).toBe(true);
  });

  it('renames a player, and keeps the name when the new one is empty', () => {
    const renamed = renamePlayer(game(), 1, '  Ana ');
    expect(renamed.players[1].name).toBe('Ana');
    expect(renamePlayer(renamed, 1, '   ').players[1].name).toBe('Ana');
  });

  // Fifteen taps on −1 are one line of the history, and a run that returns to its start is none.
  it('writes a run of one player’s life changes as one entry', () => {
    let table = game();
    const step = (playerId: number, delta: number) => {
      table = withLifeHistory(table, adjust(table, playerId, 'life', delta));
    };

    step(0, -1);
    step(0, -2);
    expect(table.history).toEqual([{ playerId: 0, from: 40, to: 37 }]);

    step(1, 5);
    expect(table.history).toEqual([
      { playerId: 0, from: 40, to: 37 },
      { playerId: 1, from: 40, to: 45 }
    ]);

    step(1, -5);
    expect(table.history).toEqual([{ playerId: 0, from: 40, to: 37 }]);

    for (let turn = 0; turn < HISTORY_LENGTH + 3; turn += 1) step(turn % 2, -1);
    expect(table.history).toHaveLength(HISTORY_LENGTH);
  });
});

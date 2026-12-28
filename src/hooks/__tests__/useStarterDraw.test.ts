import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useStarterDraw } from '../useStarterDraw';

const PLAYERS = [1, 2, 3, 4];

describe('useStarterDraw', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    delete document.documentElement.dataset.visualEffects;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('gives each player a different face and names the highest once the dice land', () => {
    const { result } = renderHook(() => useStarterDraw(PLAYERS));
    for (let game = 0; game < 200; game++) {
      act(() => result.current.run());
      expect(result.current).toMatchObject({ starterId: null, isRunning: true });
      act(() => void vi.runAllTimers());

      const { rolls, starterId } = result.current;
      const values = [...rolls.values()];
      expect([...rolls.keys()]).toEqual(PLAYERS);
      expect(new Set(values).size).toBe(PLAYERS.length);
      expect(values.every((value) => value >= 1 && value <= 20)).toBe(true);
      expect(rolls.get(starterId!)).toBe(Math.max(...values));
      expect(result.current.isRunning).toBe(false);
    }
  });

  it('keeps the starter after the dice leave the table', () => {
    // Always the highest face left: 20, 19, 18 and 17.
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    const { result } = renderHook(() => useStarterDraw(PLAYERS));
    act(() => result.current.run());
    act(() => void vi.runAllTimers());
    act(() => result.current.putDiceAway());
    expect(result.current).toMatchObject({ starterId: 1, isRunning: false });
    expect(result.current.rolls.size).toBe(0);
  });

  it('answers at once with the effects off', () => {
    document.documentElement.dataset.visualEffects = 'off';
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { result } = renderHook(() => useStarterDraw(PLAYERS));
    act(() => result.current.run());
    expect(result.current).toMatchObject({ starterId: 4, isRunning: false });
  });
});

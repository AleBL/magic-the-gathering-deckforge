import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useStarterDraw } from '../useStarterDraw';

const PLAYERS = [1, 2, 3, 4];

describe('useStarterDraw', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0.6);
  });

  afterEach(() => {
    delete document.documentElement.dataset.visualEffects;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('passes over the players in order and stops on the one drawn', () => {
    const { result } = renderHook(() => useStarterDraw(PLAYERS));
    act(() => result.current.run());

    const lit = [result.current.litId];
    while (result.current.isRunning) {
      act(() => void vi.advanceTimersToNextTimer());
      if (result.current.litId !== null) lit.push(result.current.litId);
    }

    expect(result.current.starterId).toBe(3);
    expect(lit.at(-1)).toBe(3);
    lit.slice(1).forEach((id, index) => expect(id).toBe((lit[index]! % PLAYERS.length) + 1));
  });

  it('answers at once with the effects off', () => {
    document.documentElement.dataset.visualEffects = 'off';
    const { result } = renderHook(() => useStarterDraw(PLAYERS));
    act(() => result.current.run());
    expect(result.current).toMatchObject({ starterId: 3, isRunning: false });
  });
});

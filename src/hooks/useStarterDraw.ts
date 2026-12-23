import { useCallback, useEffect, useRef, useState } from 'react';
import { isStill } from '../utils/travel';

/** The pass over the players: quick at first, slowing to the one who starts (about a second). */
const PASSES = 9;
const passDelay = (pass: number) => 60 + pass * pass * 2.6;

/** Draws who starts at the table: a light goes round the players and stops on one. */
export function useStarterDraw(playerIds: readonly number[]) {
  const [litId, setLitId] = useState<number | null>(null);
  const [starterId, setStarterId] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const clear = useCallback(() => {
    clearTimeout(timer.current);
    setLitId(null);
    setStarterId(null);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const run = () => {
    clear();
    const chosen = Math.floor(Math.random() * playerIds.length);
    if (isStill()) {
      setStarterId(playerIds[chosen]);
      return;
    }
    // Counted back from the chosen one, so the light always goes round in order.
    const pass = (step: number) => {
      const at = chosen - (PASSES - step);
      setLitId(playerIds[((at % playerIds.length) + playerIds.length) % playerIds.length]);
      timer.current = setTimeout(() => {
        if (step < PASSES) {
          pass(step + 1);
        } else {
          setLitId(null);
          setStarterId(playerIds[chosen]);
        }
      }, passDelay(step));
    };
    pass(1);
  };

  return { litId, starterId, isRunning: litId !== null, run, clear };
}

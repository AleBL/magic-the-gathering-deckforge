import { useCallback, useEffect, useRef, useState } from 'react';
import { isStill } from '../utils/travel';

/** The die lands at 1.25s; the answer comes a beat later. */
const ANSWER_MS = 1500;
const NO_ROLLS: ReadonlyMap<number, number> = new Map();

/** Draws who starts at the table: each player throws a D20, no two alike, and the highest starts. */
export function useStarterDraw(playerIds: readonly number[]) {
  const [rolls, setRolls] = useState(NO_ROLLS);
  const [round, setRound] = useState(0);
  const [starterId, setStarterId] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const putDiceAway = useCallback(() => setRolls(NO_ROLLS), []);
  const clear = useCallback(() => {
    clearTimeout(timer.current);
    setRolls(NO_ROLLS);
    setStarterId(null);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const run = () => {
    clear();
    const faces = Array.from({ length: 20 }, (_, index) => index + 1);
    const thrown = playerIds.map((id): [number, number] => [
      id,
      faces.splice(Math.floor(Math.random() * faces.length), 1)[0]
    ]);
    const [highest] = thrown.reduce((best, roll) => (roll[1] > best[1] ? roll : best));
    setRolls(new Map(thrown));
    setRound((number) => number + 1);
    if (isStill()) setStarterId(highest);
    else timer.current = setTimeout(() => setStarterId(highest), ANSWER_MS);
  };

  return { rolls, round, starterId, isRunning: rolls.size > 0 && starterId === null, run, putDiceAway, clear };
}

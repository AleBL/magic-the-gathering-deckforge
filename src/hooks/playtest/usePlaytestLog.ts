import { useCallback, useState } from 'react';
import { LogEntry } from '../../types/Playtest';
import { newId } from '../../utils/id';

export type LogAction = (text: string, mark?: Pick<LogEntry, 'kind' | 'turn'>) => void;
/** Logs a life change; `describe` writes the line for a run from `from` to `to`. */
export type LogLife = (from: number, to: number, describe: (from: number, to: number) => string) => void;

/** "21:27" in every language; `[]` followed the system, and wrote "09:27:57 PM" in Portuguese. */
const nowLabel = (): string => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function usePlaytestLog() {
  const [gameLog, setGameLog] = useState<LogEntry[]>([]);

  const logAction = useCallback<LogAction>((text, mark) => {
    setGameLog((previousLog) => [...previousLog, { id: newId(), text, timestamp: nowLabel(), ...mark }]);
  }, []);

  // Fifteen clicks on −1 used to write fifteen lines. A change right after another one extends
  // that line ("Life 20 → 5 (−15)"), and a run that comes back to where it began leaves none.
  const logLife = useCallback<LogLife>((from, to, describe) => {
    setGameLog((previousLog) => {
      const last = previousLog[previousLog.length - 1];
      if (!last?.life) {
        return [...previousLog, { id: newId(), text: describe(from, to), timestamp: nowLabel(), life: { from, to } }];
      }
      const earlier = previousLog.slice(0, -1);
      if (last.life.from === to) return earlier;
      const run = { from: last.life.from, to };
      return [...earlier, { ...last, text: describe(run.from, run.to), timestamp: nowLabel(), life: run }];
    });
  }, []);

  const resetLog = useCallback((text: string) => {
    setGameLog([{ id: 'start', text, timestamp: nowLabel(), kind: 'hand' }]);
  }, []);

  return { gameLog, setGameLog, logAction, logLife, resetLog };
}

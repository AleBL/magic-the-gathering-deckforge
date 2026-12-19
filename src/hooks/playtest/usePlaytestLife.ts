import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { startingLifeTotal } from '../../utils/playtestBoard';
import { LogLife } from './usePlaytestLog';

/** "−15" or "+3": the run's net change, with a true minus sign. */
const signed = (delta: number): string => (delta < 0 ? `−${Math.abs(delta)}` : `+${delta}`);

export function usePlaytestLife(logLife: LogLife) {
  const { t } = useTranslation();
  const [lifeTotal, setLifeTotal] = useState(startingLifeTotal());
  const [previousLifeTotal, setPreviousLifeTotal] = useState<number | null>(null);
  const skipNextLogRef = useRef(false);

  /** Undo/redo rewinds life to a past value, which is not a life change to announce. */
  const restoreLifeTotal = useCallback((value: number) => {
    skipNextLogRef.current = true;
    setLifeTotal(value);
  }, []);

  const resetLife = useCallback((value: number) => {
    skipNextLogRef.current = false;
    setLifeTotal(value);
    setPreviousLifeTotal(value);
  }, []);

  const logLifeChange = useCallback(() => {
    if (skipNextLogRef.current) {
      skipNextLogRef.current = false;
      setPreviousLifeTotal(lifeTotal);
      return;
    }
    if (previousLifeTotal !== null && previousLifeTotal !== lifeTotal) {
      logLife(previousLifeTotal, lifeTotal, (from, to) =>
        t('playtest.lifeChangedLog', { from, to, delta: signed(to - from) })
      );
    }
    setPreviousLifeTotal(lifeTotal);
  }, [lifeTotal, previousLifeTotal, logLife, t]);

  return { lifeTotal, setLifeTotal, restoreLifeTotal, resetLife, logLifeChange };
}

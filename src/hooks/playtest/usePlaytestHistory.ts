import { Dispatch, SetStateAction, useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PlaytestCard } from '../../types/Playtest';
import { LogAction } from './usePlaytestLog';
import { PlaytestZones } from './usePlaytestZones';
import type { MulliganStage } from './usePlaytestMulligan';

/** A restorable snapshot of the board for undo/redo. */
interface GameSnapshot {
  library: PlaytestCard[];
  hand: PlaytestCard[];
  battlefield: PlaytestCard[];
  graveyard: PlaytestCard[];
  exile: PlaytestCard[];
  command: PlaytestCard[];
  lifeTotal: number;
  turn: number;
  mulliganStage: MulliganStage;
}

const MAX_HISTORY = 60;

const isSameBoard = (a: GameSnapshot, b: GameSnapshot) =>
  (['library', 'hand', 'battlefield', 'graveyard', 'exile', 'command', 'lifeTotal', 'turn'] as const).every(
    (part) => a[part] === b[part]
  );

interface PlaytestHistoryArgs {
  zones: PlaytestZones;
  lifeTotal: number;
  restoreLifeTotal: (value: number) => void;
  turn: number;
  setTurn: Dispatch<SetStateAction<number>>;
  mulliganStage: MulliganStage;
  restoreMulliganStage: (stage: MulliganStage) => void;
  logAction: LogAction;
}

export function usePlaytestHistory({
  zones,
  lifeTotal,
  restoreLifeTotal,
  turn,
  setTurn,
  mulliganStage,
  restoreMulliganStage,
  logAction
}: PlaytestHistoryArgs) {
  const { t } = useTranslation();
  const { library, hand, battlefield, graveyard, exile, command } = zones;
  const { setLibrary, setHand, setBattlefield, setGraveyard, setExile, setCommand } = zones;

  const historyRef = useRef<GameSnapshot[]>([]);
  const historyIndexRef = useRef(-1);
  const skipCaptureRef = useRef(false);
  const [undoState, setUndoState] = useState({ canUndo: false, canRedo: false });

  const refreshUndoState = useCallback(() => {
    setUndoState({
      canUndo: historyIndexRef.current > 0,
      canRedo: historyIndexRef.current < historyRef.current.length - 1
    });
  }, []);

  // Meant to run as an effect after each batched board change, so the snapshot
  // reflects the committed state rather than the one the handler just asked for.
  const captureSnapshot = useCallback(() => {
    if (skipCaptureRef.current) {
      skipCaptureRef.current = false;
      return;
    }
    const snapshot: GameSnapshot = {
      library,
      hand,
      battlefield,
      graveyard,
      exile,
      command,
      lifeTotal,
      turn,
      mulliganStage
    };
    // Keeping the hand moves no card: it belongs to the move before it, not to one of its own.
    const current = historyRef.current[historyIndexRef.current];
    if (current && isSameBoard(current, snapshot)) {
      historyRef.current[historyIndexRef.current] = snapshot;
      return;
    }
    const nextHistory = historyRef.current.slice(0, historyIndexRef.current + 1);
    nextHistory.push(snapshot);
    if (nextHistory.length > MAX_HISTORY) nextHistory.shift();
    historyRef.current = nextHistory;
    historyIndexRef.current = nextHistory.length - 1;
    refreshUndoState();
  }, [library, hand, battlefield, graveyard, exile, command, lifeTotal, turn, mulliganStage, refreshUndoState]);

  const restoreSnapshot = useCallback(
    (snapshot: GameSnapshot) => {
      skipCaptureRef.current = true;
      setLibrary(snapshot.library);
      setHand(snapshot.hand);
      setBattlefield(snapshot.battlefield);
      setGraveyard(snapshot.graveyard);
      setExile(snapshot.exile);
      setCommand(snapshot.command);
      restoreLifeTotal(snapshot.lifeTotal);
      setTurn(snapshot.turn);
      restoreMulliganStage(snapshot.mulliganStage);
    },
    [
      setLibrary,
      setHand,
      setBattlefield,
      setGraveyard,
      setExile,
      setCommand,
      restoreLifeTotal,
      setTurn,
      restoreMulliganStage
    ]
  );

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    restoreSnapshot(historyRef.current[historyIndexRef.current]);
    refreshUndoState();
    logAction(t('playtest.undoLog'), { kind: 'undo' });
  }, [restoreSnapshot, refreshUndoState, logAction, t]);

  const handleRedo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    restoreSnapshot(historyRef.current[historyIndexRef.current]);
    refreshUndoState();
    logAction(t('playtest.redoLog'), { kind: 'undo' });
  }, [restoreSnapshot, refreshUndoState, logAction, t]);

  const resetHistory = useCallback(() => {
    historyRef.current = [];
    historyIndexRef.current = -1;
    skipCaptureRef.current = false;
    setUndoState({ canUndo: false, canRedo: false });
  }, []);

  return {
    captureSnapshot,
    handleUndo,
    handleRedo,
    canUndo: undoState.canUndo,
    canRedo: undoState.canRedo,
    resetHistory
  };
}

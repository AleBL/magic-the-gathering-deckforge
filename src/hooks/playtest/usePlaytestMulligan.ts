import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { PlaytestCard } from '../../types/Playtest';
import { dealOpeningHand, OPENING_HAND_SIZE } from '../../utils/playtestBoard';
import { LogAction } from './usePlaytestLog';
import { PlaytestZones } from './usePlaytestZones';

/** Where the opening hand's decision stands. The undo history keeps it with the board. */
export interface MulliganStage {
  mulligans: number;
  isMulliganPhase: boolean;
  hasKeptHand: boolean;
}

const FIRST_STAGE: MulliganStage = { mulligans: 0, isMulliganPhase: false, hasKeptHand: false };

/** `freeMulligans` cost no card: Brawl gives one (rule 903.12g). */
export function usePlaytestMulligan(deckCards: Card[], zones: PlaytestZones, logAction: LogAction, freeMulligans = 0) {
  const { t } = useTranslation();
  const { hand, setHand, setLibrary, resetZones } = zones;
  const [mulligans, setMulligans] = useState(0);
  const [isMulliganPhase, setIsMulliganPhase] = useState(false);
  const [hasKeptHand, setHasKeptHand] = useState(false);
  const [selectedToBottom, setSelectedToBottom] = useState<Set<string>>(new Set());

  const costOf = (taken: number) => Math.max(0, taken - freeMulligans);
  const cardsToBottomCount = costOf(mulligans);
  const isNextMulliganFree = mulligans < freeMulligans;

  const stage: MulliganStage = useMemo(
    () => ({ mulligans, isMulliganPhase, hasKeptHand }),
    [mulligans, isMulliganPhase, hasKeptHand]
  );
  const restoreStage = useCallback((to: MulliganStage) => {
    setMulligans(to.mulligans);
    setIsMulliganPhase(to.isMulliganPhase);
    setHasKeptHand(to.hasKeptHand);
    setSelectedToBottom(new Set());
  }, []);
  const resetMulligan = useCallback(() => restoreStage(FIRST_STAGE), [restoreStage]);

  const handleMulligan = () => {
    resetZones(dealOpeningHand(deckCards));
    const cost = costOf(mulligans + 1);
    setMulligans(mulligans + 1);
    setIsMulliganPhase(cost > 0);
    setHasKeptHand(false);
    setSelectedToBottom(new Set());
    // The new hand is seven cards, but this mulligan keeps one fewer than the last.
    logAction(t('playtest.mulliganLog', { cards: OPENING_HAND_SIZE - cost }), { kind: 'hand' });
  };

  const handleToggleCardSelection = (playtestId: string) => {
    if (!isMulliganPhase) return;

    setSelectedToBottom((previousSelection) => {
      const nextSelection = new Set(previousSelection);
      if (nextSelection.has(playtestId)) {
        nextSelection.delete(playtestId);
      } else if (nextSelection.size < cardsToBottomCount) {
        nextSelection.add(playtestId);
      }
      return nextSelection;
    });
  };

  const handleConfirmMulligan = () => {
    if (selectedToBottom.size !== cardsToBottomCount) return;

    const cardsToKeep: PlaytestCard[] = [];
    const cardsToBottom: PlaytestCard[] = [];
    hand.forEach((item) => {
      if (selectedToBottom.has(item.playtestId)) {
        cardsToBottom.push(item);
      } else {
        cardsToKeep.push(item);
      }
    });

    setHand(cardsToKeep);
    setLibrary((previousLibrary) => [
      ...previousLibrary,
      ...cardsToBottom.map((item) => ({ ...item, isFaceDown: true }))
    ]);
    setIsMulliganPhase(false);
    setHasKeptHand(true);
    setSelectedToBottom(new Set());

    logAction(t('playtest.keptHandLog', { count: OPENING_HAND_SIZE - cardsToBottomCount }), { kind: 'hand' });
  };

  const handleKeepHand = () => {
    setIsMulliganPhase(false);
    setHasKeptHand(true);
    setSelectedToBottom(new Set());
    logAction(t('playtest.keptHandLog', { count: OPENING_HAND_SIZE - cardsToBottomCount }), { kind: 'hand' });
  };

  return {
    mulligans,
    cardsToBottomCount,
    isNextMulliganFree,
    isMulliganPhase,
    hasKeptHand,
    selectedToBottom,
    handleMulligan,
    handleToggleCardSelection,
    handleConfirmMulligan,
    handleKeepHand,
    resetMulligan,
    stage,
    restoreStage
  };
}

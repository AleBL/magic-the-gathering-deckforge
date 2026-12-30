import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../types/Card';
import { DeckFormatType } from '../types/enums';
import { dealOpeningHand, OPENING_HAND_SIZE, startingLifeTotal } from '../utils/playtestBoard';
import { mainDeckOf } from '../utils/sampleHand';
import { usePlaytestBattlefield } from './playtest/usePlaytestBattlefield';
import { usePlaytestCardMoves } from './playtest/usePlaytestCardMoves';
import { usePlaytestFaceChoice } from './playtest/usePlaytestFaceChoice';
import { usePlaytestHistory } from './playtest/usePlaytestHistory';
import { usePlaytestLibrary } from './playtest/usePlaytestLibrary';
import { usePlaytestLife } from './playtest/usePlaytestLife';
import { usePlaytestLog } from './playtest/usePlaytestLog';
import { usePlaytestMulligan } from './playtest/usePlaytestMulligan';
import { usePlaytestTurn } from './playtest/usePlaytestTurn';
import { usePlaytestZones } from './playtest/usePlaytestZones';

export function usePlaytestSimulator(deckCards: Card[], deckFormat?: string, isOpen?: boolean) {
  const { t } = useTranslation();
  const log = usePlaytestLog();
  const { logAction } = log;
  const zones = usePlaytestZones();
  const life = usePlaytestLife(log.logLife);
  const turnState = usePlaytestTurn(zones, logAction);
  const mulligan = usePlaytestMulligan(deckCards, zones, logAction, deckFormat === DeckFormatType.BRAWL ? 1 : 0);
  const history = usePlaytestHistory({
    zones,
    lifeTotal: life.lifeTotal,
    restoreLifeTotal: life.restoreLifeTotal,
    turn: turnState.turn,
    setTurn: turnState.setTurn,
    mulliganStage: mulligan.stage,
    restoreMulliganStage: mulligan.restoreStage,
    logAction
  });
  const battlefieldActions = usePlaytestBattlefield(zones, logAction);
  const cardMoves = usePlaytestCardMoves(zones, logAction);
  const faceChoice = usePlaytestFaceChoice(zones, logAction);
  const libraryActions = usePlaytestLibrary(zones, logAction);

  const commanderCount = mainDeckOf(deckCards).filter((card) => card.isCommander).length;
  const { resetZones } = zones;
  const { resetLife, logLifeChange } = life;
  const { resetLog } = log;
  const { resetHistory, captureSnapshot } = history;
  const { resetMulligan } = mulligan;
  const { handleCancelFaceChoice } = faceChoice;
  const { setTurn } = turnState;

  // The effects below also run for the empty table before the first deal, which is no move to undo
  // and whose life total is no change to log.
  const [isDealt, setIsDealt] = useState(false);

  const startSimulation = useCallback(() => {
    if (deckCards.length === 0) return;
    setIsDealt(true);
    resetZones(dealOpeningHand(deckCards));
    resetLife(startingLifeTotal(deckFormat));
    resetMulligan();
    handleCancelFaceChoice();
    setTurn(1);
    resetLog(t('playtest.gameStartedLog'));
    resetHistory();
  }, [
    deckCards,
    deckFormat,
    t,
    resetZones,
    resetLife,
    resetMulligan,
    handleCancelFaceChoice,
    setTurn,
    resetLog,
    resetHistory
  ]);

  // The three effects below run in this order on every commit and depend on it: a fresh game
  // resets the history refs before the capture below reads them, and the life log has to see
  // the restore flag that undo sets. Moving one past another changes what undo returns to.
  useEffect(() => {
    if (isOpen) {
      startSimulation();
    }
  }, [isOpen, startSimulation]);

  useEffect(() => {
    if (isDealt) logLifeChange();
  }, [isDealt, logLifeChange]);

  useEffect(() => {
    if (isDealt) captureSnapshot();
  }, [isDealt, captureSnapshot]);

  // Untouched since the deal: the table asks whether the player keeps the hand. A card played or
  // drawn answers it.
  const isHandOffered =
    zones.command.length === commanderCount &&
    !mulligan.hasKeptHand &&
    !mulligan.isMulliganPhase &&
    turnState.turn === 1 &&
    zones.battlefield.length === 0 &&
    zones.graveyard.length === 0 &&
    zones.hand.length > 0 &&
    zones.hand.length <= OPENING_HAND_SIZE;

  return {
    library: zones.library,
    hand: zones.hand,
    battlefield: zones.battlefield,
    graveyard: zones.graveyard,
    exile: zones.exile,
    command: zones.command,
    lifeTotal: life.lifeTotal,
    setLifeTotal: life.setLifeTotal,
    mulligans: mulligan.mulligans,
    cardsToBottomCount: mulligan.cardsToBottomCount,
    isNextMulliganFree: mulligan.isNextMulliganFree,
    isMulliganPhase: mulligan.isMulliganPhase,
    isHandOffered,
    selectedToBottom: mulligan.selectedToBottom,
    turn: turnState.turn,
    gameLog: log.gameLog,
    setGameLog: log.setGameLog,
    handleUndo: history.handleUndo,
    handleRedo: history.handleRedo,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    startSimulation,
    handleMulligan: mulligan.handleMulligan,
    handleToggleCardSelection: mulligan.handleToggleCardSelection,
    handleConfirmMulligan: mulligan.handleConfirmMulligan,
    handleKeepHand: mulligan.handleKeepHand,
    handleDrawCard: libraryActions.handleDrawCard,
    handleShuffleLibrary: libraryActions.handleShuffleLibrary,
    handlePlayCard: faceChoice.handlePlayCard,
    pendingFaceChoice: faceChoice.pendingFaceChoice,
    handleChooseFace: faceChoice.handleChooseFace,
    handleCancelFaceChoice,
    handleToggleTapCard: battlefieldActions.handleToggleTapCard,
    handleAddCounter: battlefieldActions.handleAddCounter,
    handleRemoveCounter: battlefieldActions.handleRemoveCounter,
    handleToggleFaceDown: battlefieldActions.handleToggleFaceDown,
    handleSendToGraveyard: cardMoves.handleSendToGraveyard,
    handleSendToExile: cardMoves.handleSendToExile,
    handleLibraryToGraveyard: cardMoves.handleLibraryToGraveyard,
    handleDiscardFromHand: cardMoves.handleDiscardFromHand,
    handleSendToLibraryPosition: cardMoves.handleSendToLibraryPosition,
    handleReturnToHand: cardMoves.handleReturnToHand,
    handleReturnToCommand: cardMoves.handleReturnToCommand,
    handleUntapAll: battlefieldActions.handleUntapAll,
    handleSummonToken: battlefieldActions.handleSummonToken,
    handleNextTurn: turnState.handleNextTurn,
    moveCard: zones.moveCard,
    setLibrary: zones.setLibrary,
    setGraveyard: zones.setGraveyard,
    logAction
  };
}

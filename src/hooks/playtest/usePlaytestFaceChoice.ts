import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PlaytestCard } from '../../types/Playtest';
import { PlaytestZone } from '../../types/enums';
import { cardWithFace, isDoubleFaced, localizedCardName } from '../../utils/cardFaces';
import { applyZoneTransform, playtestCardName } from '../../utils/playtestBoard';
import { isInstantOrSorcery } from '../../utils/cardTypePredicates';
import { LogAction } from './usePlaytestLog';
import { PlaytestZones } from './usePlaytestZones';

/** Playing a card from hand, including the face prompt a double-faced card has to answer first. */
export function usePlaytestFaceChoice(zones: PlaytestZones, logAction: LogAction) {
  const { t } = useTranslation();
  const { hand, command, setHand, setCommand, setBattlefield, moveCard } = zones;
  const [pendingFaceChoice, setPendingFaceChoice] = useState<PlaytestCard | null>(null);

  const handlePlayCard = useCallback(
    (playtestId: string) => {
      // Genuinely double-faced cards (transform/MDFC) must declare which face
      // is being played — hold the card in hand and ask first.
      const inHand = [...hand, ...command].find((item) => item.playtestId === playtestId);
      const from = command.includes(inHand!) ? PlaytestZone.COMMAND : PlaytestZone.HAND;
      if (inHand && isDoubleFaced(inHand.card)) {
        setPendingFaceChoice(inHand);
        return;
      }
      // An instant or sorcery resolves and goes to the graveyard; it never stays on the table.
      if (inHand && isInstantOrSorcery(inHand.card)) {
        const cast = moveCard(playtestId, PlaytestZone.HAND, PlaytestZone.GRAVEYARD);
        if (cast) logAction(t('playtest.castSpellLog', { name: playtestCardName(cast) }), { kind: 'cast' });
        return;
      }
      const moved = moveCard(playtestId, from, PlaytestZone.BATTLEFIELD);
      if (moved) logAction(t('playtest.playedCardLog', { name: playtestCardName(moved) }), { kind: 'play' });
    },
    [hand, command, moveCard, logAction, t]
  );

  const handleChooseFace = useCallback(
    (faceIndex: number) => {
      if (!pendingFaceChoice) return;
      const pending = pendingFaceChoice;
      setPendingFaceChoice(null);

      // The card may have left the hand meanwhile (e.g. undo); bail out safely.
      const stillInHand = [...hand, ...command].some((item) => item.playtestId === pending.playtestId);
      if (!stillInHand) return;

      const playedCard = cardWithFace(pending.card, faceIndex);
      // A modal card cast as its instant or sorcery face resolves into the graveyard.
      if (isInstantOrSorcery(playedCard)) {
        const cast = moveCard(pending.playtestId, PlaytestZone.HAND, PlaytestZone.GRAVEYARD);
        if (cast) logAction(t('playtest.castSpellLog', { name: localizedCardName(playedCard) }), { kind: 'cast' });
        return;
      }
      // Route battlefield entry through the same normalization every other
      // zone move uses, so DFCs can't drift from regular cards.
      const entering = applyZoneTransform(
        { ...pending, card: playedCard, baseCard: pending.card },
        PlaytestZone.BATTLEFIELD
      );
      const without = (zone: PlaytestCard[]) => zone.filter((item) => item.playtestId !== pending.playtestId);
      setHand(without);
      setCommand(without);
      setBattlefield((previousBattlefield) => [...previousBattlefield, entering]);
      logAction(t('playtest.playedCardLog', { name: localizedCardName(playedCard) }), { kind: 'play' });
    },
    [pendingFaceChoice, hand, command, setHand, setCommand, setBattlefield, moveCard, logAction, t]
  );

  const handleCancelFaceChoice = useCallback(() => {
    setPendingFaceChoice(null);
  }, []);

  return { pendingFaceChoice, handlePlayCard, handleChooseFace, handleCancelFaceChoice };
}

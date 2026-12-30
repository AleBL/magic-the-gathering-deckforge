import { useTranslation } from 'react-i18next';
import { usePlaytestContext } from './PlaytestContext';
import { PlaytestCard } from '../../types/Playtest';
import { PlaytestZone } from '../../types/enums';

/** The right-click menu for a battlefield card: counters, face-down, and zone moves. */
export function PlaytestBattlefieldContextMenu({ playtestId }: { readonly playtestId: string }) {
  const { t } = useTranslation();
  const {
    setContextMenu,
    setSelectedDetailCard,
    handleAddCounter,
    handleRemoveCounter,
    handleToggleFaceDown,
    handleReturnToHand,
    handleReturnToCommand,
    handleSendToGraveyard,
    handleSendToExile,
    battlefield
  } = usePlaytestContext();

  const entry = battlefield.find((card: PlaytestCard) => card.playtestId === playtestId);
  const isFaceDown = entry?.isFaceDown;
  const isCommander = (entry?.baseCard ?? entry?.card)?.isCommander;

  return (
    <>
      <button
        type="button"
        className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
        onClick={() => {
          if (entry) setSelectedDetailCard(entry.card);
          setContextMenu(null);
        }}
      >
        {t('cardDetails.viewCardDetails')}
      </button>
      <div className="h-px bg-surface-2 my-1"></div>
      <button
        type="button"
        className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
        onClick={() => {
          handleAddCounter(playtestId);
          setContextMenu(null);
        }}
      >
        {t('playtest.addCounter')}
      </button>
      <button
        type="button"
        className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
        onClick={() => {
          handleRemoveCounter(playtestId);
          setContextMenu(null);
        }}
      >
        {t('playtest.removeCounter')}
      </button>
      <div className="h-px bg-surface-2 my-1"></div>
      <button
        type="button"
        className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
        onClick={() => {
          handleToggleFaceDown(playtestId);
          setContextMenu(null);
        }}
      >
        {isFaceDown ? t('playtest.toggleFaceUp') : t('playtest.toggleFaceDown')}
      </button>
      <div className="h-px bg-surface-2 my-1"></div>
      <button
        type="button"
        className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
        onClick={() => {
          handleReturnToHand(playtestId, PlaytestZone.BATTLEFIELD);
          setContextMenu(null);
        }}
      >
        {t('playtest.returnToHand')}
      </button>
      {isCommander ? (
        <button
          type="button"
          className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
          onClick={() => {
            handleReturnToCommand(playtestId);
            setContextMenu(null);
          }}
        >
          {t('playtest.toCommandZone')}
        </button>
      ) : null}
      <button
        type="button"
        className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
        onClick={() => {
          handleSendToGraveyard(playtestId);
          setContextMenu(null);
        }}
      >
        {t('playtest.moveToGraveyard')}
      </button>
      <button
        type="button"
        className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
        onClick={() => {
          handleSendToExile(playtestId, PlaytestZone.BATTLEFIELD);
          setContextMenu(null);
        }}
      >
        {t('playtest.moveToExile')}
      </button>
    </>
  );
}

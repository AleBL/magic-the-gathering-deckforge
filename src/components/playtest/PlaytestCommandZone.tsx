import { useTranslation } from 'react-i18next';
import { CrownIcon } from '../icons';
import { usePlaytestContext } from './PlaytestContext';
import { PlaytestDragData } from '../../types/Playtest';
import { PLAYTEST_PILE_SIZE_CLASSES } from '../../constants';
import { playtestCardName } from '../../utils/playtestBoard';
import { travelName } from '../../utils/travel';

/** The commanders waiting outside the library, a press from the table; an empty place takes one back. */
export function PlaytestCommandZone() {
  const { t } = useTranslation();
  const table = usePlaytestContext();
  const { command, battlefield, handlePlayCard, handleReturnToCommand, getCardImageUrl, isMulliganPhase } = table;
  // Wherever the commander went, its place stays on the table to come back to.
  const isCommanderGame = [command, battlefield, table.graveyard, table.exile, table.hand, table.library].some((zone) =>
    zone.some((item) => (item.baseCard ?? item.card).isCommander)
  );
  if (!isCommanderGame) return null;

  return (
    <div
      className="playtest-command"
      role="group"
      aria-label={t('playtest.command')}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        try {
          const data = JSON.parse(event.dataTransfer.getData('text/plain')) as PlaytestDragData;
          const dropped = battlefield.find((item) => item.playtestId === data.id);
          if ((dropped?.baseCard ?? dropped?.card)?.isCommander) handleReturnToCommand(data.id);
        } catch {
          // Not a card of this table.
        }
      }}
    >
      {command.length === 0 ? (
        <div className={`playtest-pile playtest-command-empty ${PLAYTEST_PILE_SIZE_CLASSES}`}>
          <CrownIcon aria-hidden="true" />
          {t('playtest.command')}
        </div>
      ) : (
        command.map((item) => (
          <button
            key={item.playtestId}
            type="button"
            className={`playtest-pile group relative ${PLAYTEST_PILE_SIZE_CLASSES}`}
            disabled={isMulliganPhase}
            onClick={() => handlePlayCard(item.playtestId)}
            title={t('playtest.castCommander', { name: playtestCardName(item) })}
            aria-label={t('playtest.castCommander', { name: playtestCardName(item) })}
          >
            <img
              src={getCardImageUrl(item.card)}
              style={{ viewTransitionName: travelName(item.playtestId) }}
              alt=""
              className="playtest-pile-card h-full w-full rounded-[10px] object-cover"
            />
            <span className="playtest-command-label">{t('playtest.cast')}</span>
          </button>
        ))
      )}
    </div>
  );
}

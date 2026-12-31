import { useTranslation } from 'react-i18next';
import { CrownIcon } from '../icons';
import { usePlaytestContext } from './PlaytestContext';
import { usePlaytestDrop } from './usePlaytestDrop';
import { PLAYTEST_PILE_SIZE_CLASSES } from '../../constants';
import { getCardImageUrl } from '../../utils/cardImage';
import { playtestCardName } from '../../utils/playtestBoard';
import { travelName } from '../../utils/travel';

/** The commanders waiting outside the library, a press from the table; an empty place takes one back. */
export function PlaytestCommandZone() {
  const { t } = useTranslation();
  const table = usePlaytestContext();
  const { command, battlefield, handlePlayCard, handleReturnToCommand, isMulliganPhase } = table;
  const { dropProps } = usePlaytestDrop('command', ({ id }) => {
    const dropped = battlefield.find((item) => item.playtestId === id);
    if ((dropped?.baseCard ?? dropped?.card)?.isCommander) handleReturnToCommand(id);
  });
  // Wherever the commander went, its place stays on the table to come back to.
  const isCommanderGame = [command, battlefield, table.graveyard, table.exile, table.hand, table.library].some((zone) =>
    zone.some((item) => (item.baseCard ?? item.card).isCommander)
  );
  if (!isCommanderGame) return null;

  return (
    <div className="playtest-command" role="group" aria-label={t('playtest.command')} {...dropProps}>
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

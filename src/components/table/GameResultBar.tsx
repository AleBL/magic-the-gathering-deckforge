import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck } from 'react-icons/lu';
import { ChaliceIcon, QuillIcon, RestartIcon } from '../icons';
import { db } from '../../db/database';
import { Deck, MatchRecord } from '../../types/Deck';
import { newId } from '../../utils/id';
import { TableGame, TablePlayer } from '../../utils/lifeCounter';
import { logger } from '../../utils/logger';

/** One player left: names the winner and offers to write the game in the decks' diaries. */
export function GameResultBar({
  game,
  decks,
  winner,
  starterId,
  onNewGame
}: {
  readonly game: TableGame;
  readonly decks: Deck[];
  readonly winner: TablePlayer;
  readonly starterId?: number | null;
  readonly onNewGame: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [first, setFirst] = useState(starterId ?? game.players[0].id);
  const [isLogged, setIsLogged] = useState(false);
  const deckOf = (player: TablePlayer) => decks.find(({ id }) => id === player.deckId);
  const brought = game.players.filter(deckOf);

  const log = async () => {
    const playedAt = new Date().toISOString();
    const records = brought.map((player): MatchRecord => {
      const opponents = game.players
        .filter(({ id }) => id !== player.id)
        .map((other) => deckOf(other)?.name ?? other.name);
      return {
        id: newId(),
        deckId: player.deckId ?? '',
        result: player.id === winner.id ? 'win' : 'loss',
        opponent: opponents.join(', '),
        opponents,
        onPlay: player.id === first,
        playedAt
      };
    });
    try {
      await db.matches.bulkPut(records);
      setIsLogged(true);
    } catch (error) {
      logger.error('Failed to log the game:', error);
    }
  };

  const diaries =
    brought.length > 2
      ? t('lifeCounter.loggedInMany', { amount: brought.length })
      : t('lifeCounter.loggedIn', {
          decks: new Intl.ListFormat(i18n.language).format(brought.map((player) => deckOf(player)?.name ?? ''))
        });

  return (
    <div className="result-bar" role="status">
      <p className="result-bar-name">
        <ChaliceIcon aria-hidden="true" />
        {t('lifeCounter.wonGame', { name: winner.name })}
      </p>
      {brought.length === 0 ? (
        <p className="result-bar-note">{t('lifeCounter.chooseDecksToLog')}</p>
      ) : isLogged ? (
        <p className="result-bar-note">
          <LuCheck aria-hidden="true" /> {diaries}
        </p>
      ) : (
        <label className="result-bar-first">
          {t('matchLog.whoStarted')}
          <select value={first} onChange={(event) => setFirst(Number(event.target.value))}>
            {game.players.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="result-bar-actions">
        {brought.length > 0 && !isLogged ? (
          <button type="button" className="primary-button" onClick={() => void log()}>
            <QuillIcon aria-hidden="true" />
            {t('lifeCounter.logGame')}
          </button>
        ) : null}
        <button type="button" className="secondary-button" onClick={onNewGame}>
          <RestartIcon aria-hidden="true" />
          {t('lifeCounter.newGame')}
        </button>
      </div>
    </div>
  );
}

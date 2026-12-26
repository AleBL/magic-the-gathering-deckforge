import { ReactNode, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { LuMinus, LuX } from 'react-icons/lu';
import { ChaliceIcon, PencilIcon, TrashIcon } from '../icons';
import { db } from '../../db/database';
import { MatchRecord, MatchResult } from '../../types/Deck';
import { newId } from '../../utils/id';
import { bySeats, matchSummary, matchupTable, opponentsOf } from '../../utils/matchStats';
import { logger } from '../../utils/logger';
import { dispatchToast } from '../../utils/toastHelper';
import { OpponentFields } from './OpponentFields';

interface MatchLogPanelProps {
  deckId: string;
}

const RESULTS: { value: MatchResult; icon: ReactNode; label: string }[] = [
  { value: 'win', icon: <ChaliceIcon aria-hidden="true" />, label: 'matchLog.logWin' },
  { value: 'loss', icon: <LuX aria-hidden="true" />, label: 'matchLog.logLoss' },
  { value: 'draw', icon: <LuMinus aria-hidden="true" />, label: 'matchLog.logDraw' }
];
const RESULT_ICON = Object.fromEntries(RESULTS.map(({ value, icon }) => [value, icon]));
/** The run of seals over the table: enough to read a trend, in one line on a phone. */
const SEALS_SHOWN = 12;

const percent = (rate: number | null) => (rate === null ? '' : `${Math.round(rate * 100)}%`);

/**
 * A diary of games played with a saved deck: result, opponent, play or draw. It turns into a
 * win rate overall, on the play and on the draw, and by matchup.
 */
function MatchLogPanel({ deckId }: MatchLogPanelProps) {
  const { t, i18n } = useTranslation();
  const matches = useLiveQuery(
    () => db.matches.where('deckId').equals(deckId).reverse().sortBy('playedAt'),
    [deckId],
    [] as MatchRecord[]
  );
  const [opponents, setOpponents] = useState<string[]>([]);
  const [isOnPlay, setIsOnPlay] = useState(true);
  const [notes, setNotes] = useState('');
  const [isNoting, setIsNoting] = useState(false);
  const [justLogged, setJustLogged] = useState<string | null>(null);

  const summary = matchSummary(matches);
  const matchups = matchupTable(matches);
  const tables = bySeats(matches);
  const knownOpponents = matchups.map((row) => row.opponent).filter(Boolean);

  const logGame = async (result: MatchResult) => {
    const record: MatchRecord = {
      id: newId(),
      deckId,
      result,
      opponent: opponents.join(', '),
      opponents,
      onPlay: isOnPlay,
      notes: notes.trim() || undefined,
      playedAt: new Date().toISOString()
    };
    try {
      await db.matches.put(record);
      setNotes('');
      setIsNoting(false);
      setJustLogged(record.id);
      dispatchToast(t('matchLog.logged', { result: t(`matchLog.results.${result}`) }), 'success', {
        label: t('common.undo'),
        onClick: () => void db.matches.delete(record.id)
      });
    } catch (error) {
      logger.error('Failed to log the game:', error);
    }
  };

  const deleteGame = async (match: MatchRecord) => {
    await db.matches.delete(match.id);
    dispatchToast(t('matchLog.deleted'), 'success', {
      label: t('common.undo'),
      onClick: () => void db.matches.put(match)
    });
  };

  return (
    <section className="min-w-0 space-y-4">
      <h3 className="rule-heading font-display">{t('matchLog.title')}</h3>

      <div className="match-form">
        <OpponentFields
          opponents={opponents}
          known={knownOpponents}
          isOnPlay={isOnPlay}
          onChange={setOpponents}
          onPlayChange={setIsOnPlay}
        />
        {isNoting ? (
          <label className="match-field">
            <span>{t('matchLog.notes')}</span>
            {/* eslint-disable-next-line jsx-a11y/no-autofocus -- opened by the press right before it */}
            <input autoFocus value={notes} onChange={(event) => setNotes(event.target.value)} />
          </label>
        ) : (
          <button type="button" className="match-note-button" onClick={() => setIsNoting(true)}>
            <PencilIcon aria-hidden="true" />
            {t('matchLog.addNote')}
          </button>
        )}
        <div className="match-buttons" role="group" aria-label={t('matchLog.result')}>
          {RESULTS.map(({ value, icon, label }) => (
            <button
              key={value}
              type="button"
              className="match-button"
              data-result={value}
              onClick={() => void logGame(value)}
            >
              {icon}
              {t(label)}
            </button>
          ))}
        </div>
        <p className="match-hint">{t('matchLog.logHint')}</p>
      </div>

      {matches.length === 0 ? (
        <p className="text-sm text-fg-muted">{t('matchLog.empty')}</p>
      ) : (
        <>
          <ol className="match-seals" aria-label={t('matchLog.streak')}>
            {matches
              .slice(0, SEALS_SHOWN)
              .reverse()
              .map((match) => (
                <li
                  key={match.id}
                  className="match-seal"
                  data-result={match.result}
                  data-new={match.id === justLogged || undefined}
                  title={`${t(`matchLog.results.${match.result}`)}: ${match.opponent || t('matchLog.unknownOpponent')}`}
                >
                  {RESULT_ICON[match.result]}
                  <span className="sr-only">{t(`matchLog.results.${match.result}`)}</span>
                </li>
              ))}
          </ol>

          <dl className="grid grid-cols-3 gap-3 text-sm">
            {(
              [
                ['overall', summary.overall],
                ['onPlayRate', summary.onPlay],
                ['onDrawRate', summary.onDraw]
              ] as const
            ).map(([key, record]) => (
              <div key={key} className="stat-tile">
                <dt className="stat-tile-label">{t(`matchLog.${key}`)}</dt>
                {record.winRate === null ? (
                  <dd className="text-sm text-fg-muted">{t('matchLog.noneYet')}</dd>
                ) : (
                  <>
                    <dd className="stat-tile-value font-display text-gilt">{percent(record.winRate)}</dd>
                    <dd className="text-xs text-fg-muted">
                      {t('matchLog.record', { wins: record.wins, losses: record.losses, draws: record.draws })}
                    </dd>
                  </>
                )}
              </div>
            ))}
          </dl>

          {tables.some(({ seats }) => seats > 2) ? (
            <ul className="match-tables" aria-label={t('matchLog.byTable')}>
              {tables.map(({ seats, winRate, games }) => (
                <li key={seats}>
                  <span>{seats === 2 ? t('matchLog.oneOnOne') : t('matchLog.tableOf', { seats })}</span>
                  <span className="match-meter" aria-hidden="true">
                    <span style={{ width: `${(winRate ?? 0) * 100}%` }} />
                    <i style={{ left: `${100 / seats}%` }} />
                  </span>
                  <strong>{percent(winRate) || t('matchLog.onlyDraws')}</strong>
                  <small>{t('matchLog.tableNote', { count: games, share: Math.round(100 / seats) })}</small>
                </li>
              ))}
            </ul>
          ) : null}

          <table className="w-full text-sm">
            <caption className="mb-1 text-left text-xs text-fg-muted">{t('matchLog.byMatchup')}</caption>
            <thead>
              <tr className="text-left text-xs text-fg-muted">
                <th className="py-1 font-normal">{t('matchLog.opponent')}</th>
                <th className="py-1 font-normal text-right">{t('matchLog.games')}</th>
                <th className="py-1 font-normal text-right">{t('matchLog.winRate')}</th>
              </tr>
            </thead>
            <tbody>
              {matchups.map((row) => (
                <tr key={row.opponent} className="border-t border-line">
                  <td className="py-1.5 text-fg">{row.opponent || t('matchLog.unknownOpponent')}</td>
                  <td className="py-1.5 text-right text-fg-secondary">{row.games}</td>
                  <td className="py-1.5 text-right text-fg">{percent(row.winRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ol className="space-y-1 text-sm" aria-label={t('matchLog.recent')}>
            {matches.slice(0, 10).map((match) => (
              <li key={match.id} className="flex items-center gap-3 border-t border-line pt-1">
                <span className="w-16 shrink-0 text-fg">{t(`matchLog.results.${match.result}`)}</span>
                <span className="min-w-0 flex-1 truncate text-fg-secondary">
                  {opponentsOf(match).length > 1 ? (
                    <span className="match-seats">
                      {t('matchLog.tableOf', { seats: opponentsOf(match).length + 1 })}
                    </span>
                  ) : null}
                  {match.opponent || t('matchLog.unknownOpponent')}
                  {match.notes ? <span className="ml-2 text-fg-muted">{match.notes}</span> : null}
                </span>
                <span className="shrink-0 text-xs text-fg-muted">
                  {match.onPlay ? t('matchLog.play') : t('matchLog.draw')}
                </span>
                <time dateTime={match.playedAt} className="shrink-0 text-xs text-fg-muted">
                  {new Date(match.playedAt).toLocaleDateString(i18n.language)}
                </time>
                <button
                  type="button"
                  onClick={() => void deleteGame(match)}
                  aria-label={t('matchLog.delete')}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-fg-muted hover:bg-surface-2 hover:text-danger max-sm:size-11"
                >
                  <TrashIcon aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

export default MatchLogPanel;

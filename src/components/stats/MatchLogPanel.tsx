import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { LuTrash2 } from 'react-icons/lu';
import { db } from '../../db/database';
import { MatchRecord, MatchResult } from '../../types/Deck';
import { newId } from '../../utils/id';
import { matchSummary, matchupTable } from '../../utils/matchStats';
import { logger } from '../../utils/logger';
import { dispatchToast } from '../../utils/toastHelper';
import { SegmentedControl } from '../ui/SegmentedControl';

interface MatchLogPanelProps {
  deckId: string;
}

const RESULTS: MatchResult[] = ['win', 'loss', 'draw'];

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
  const [result, setResult] = useState<MatchResult>('win');
  const [opponent, setOpponent] = useState('');
  const [onPlay, setOnPlay] = useState(true);
  const [notes, setNotes] = useState('');

  const summary = matchSummary(matches);
  const matchups = matchupTable(matches);
  const knownOpponents = matchups.map((row) => row.opponent).filter(Boolean);

  const logGame = async () => {
    const record: MatchRecord = {
      id: newId(),
      deckId,
      result,
      opponent: opponent.trim(),
      onPlay,
      notes: notes.trim() || undefined,
      playedAt: new Date().toISOString()
    };
    try {
      await db.matches.put(record);
      setNotes('');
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

      <form
        className="match-form"
        onSubmit={(event) => {
          event.preventDefault();
          void logGame();
        }}
      >
        <div className="match-field">
          <span>{t('matchLog.result')}</span>
          <SegmentedControl
            ariaLabel={t('matchLog.result')}
            value={result}
            onChange={setResult}
            options={RESULTS.map((value) => ({ value, label: t(`matchLog.results.${value}`) }))}
          />
        </div>
        <div className="match-field">
          <span>{t('matchLog.whoStarted')}</span>
          <SegmentedControl
            ariaLabel={t('matchLog.whoStarted')}
            value={onPlay ? 'me' : 'them'}
            onChange={(value) => setOnPlay(value === 'me')}
            options={[
              { value: 'me', label: t('matchLog.iStarted') },
              { value: 'them', label: t('matchLog.opponent') }
            ]}
          />
        </div>
        <label className="match-field">
          <span>{t('matchLog.opponentDeck')}</span>
          <input
            value={opponent}
            onChange={(event) => setOpponent(event.target.value)}
            list={`opponents-${deckId}`}
            placeholder={t('matchLog.opponentPlaceholder')}
          />
          <datalist id={`opponents-${deckId}`}>
            {knownOpponents.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>
        <label className="match-field">
          <span>{t('matchLog.notes')}</span>
          <input value={notes} onChange={(event) => setNotes(event.target.value)} />
        </label>
        <button type="submit" className="primary-button justify-self-start">
          {t('matchLog.logGame')}
        </button>
      </form>

      {matches.length === 0 ? (
        <p className="text-sm text-fg-muted">{t('matchLog.empty')}</p>
      ) : (
        <>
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
                  <LuTrash2 aria-hidden="true" />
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

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { LuChevronRight, LuMinus, LuPlus, LuX } from 'react-icons/lu';
import { D20Icon, PencilIcon, RestartIcon } from '../icons';
import { RollingDie } from '../icons/RollingDie';
import { db } from '../../db/database';
import { Deck } from '../../types/Deck';
import { coverStyle, deckCloth, resolveDeckCoverArt } from '../../utils/deckCover';
import { STORAGE_KEYS } from '../../constants/storage';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useWakeLock } from '../../hooks/useWakeLock';
import { GameResultBar } from './GameResultBar';
import { LifeDrama } from './LifeDrama';
import { LifeFigure } from '../ui/LifeFigure';
import { useLongPress } from '../../hooks/useLongPress';
import { useStarterDraw } from '../../hooks/useStarterDraw';
import {
  adjust,
  adjustCommanderDamage,
  isGameInProgress,
  isOut,
  isTableGame,
  newGame,
  PLAYER_COUNT_OPTIONS,
  renamePlayer,
  STARTING_LIFE_OPTIONS,
  TableGame,
  TablePlayer,
  withLifeHistory
} from '../../utils/lifeCounter';

interface LifeCounterProps {
  onClose: () => void;
}

function readStoredGame(): TableGame | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEYS.tableGame) ?? 'null');
    return isTableGame(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function StepButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center rounded-md border border-line-strong bg-surface-1 text-fg-secondary hover:bg-surface-2 active:scale-[0.97] transition-colors"
    >
      {children}
    </button>
  );
}

/** How far a held half moves life: a quick five for a creature's hit or a burn spell. */
const HELD_STEP = 5;

/**
 * One half of a player's total: a tap moves life by one, a press held half a second by five. The
 * round sign is what shows; the whole half takes the tap.
 */
function LifeHalf({ sign, label, onStep }: { sign: 1 | -1; label: string; onStep: (delta: number) => void }) {
  const { t } = useTranslation();
  const longPress = useLongPress(() => onStep(sign * HELD_STEP));
  const Icon = sign < 0 ? LuMinus : LuPlus;
  return (
    <button
      type="button"
      {...longPress.handlers}
      onClick={() => {
        if (longPress.consumeLongPress()) return;
        onStep(sign);
      }}
      aria-label={label}
      title={t('lifeCounter.holdHint')}
      className={`life-half group/half absolute inset-y-0 flex w-1/2 items-center justify-center ${
        sign < 0 ? 'left-0 pr-[18%]' : 'right-0 pl-[18%]'
      }`}
    >
      <span className="life-sign group-hover/half:bg-surface-2">
        <Icon aria-hidden="true" />
      </span>
    </button>
  );
}

/** A player's name, renamed in place: "Player 1" means nothing at a table of four. */
function PlayerName({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);

  if (draft !== null) {
    const commit = () => {
      onRename(draft);
      setDraft(null);
    };
    return (
      <input
        // eslint-disable-next-line jsx-a11y/no-autofocus -- opened by the user's own click on the name
        autoFocus
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
          if (event.key === 'Escape') {
            event.stopPropagation();
            setDraft(null);
          }
        }}
        aria-label={t('lifeCounter.rename', { name })}
        maxLength={24}
        className="life-player-name-input"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setDraft(name)}
      aria-label={t('lifeCounter.rename', { name })}
      className="life-player-name group/name inline-flex items-center gap-1.5"
    >
      {name}
      <PencilIcon
        className="text-xs text-fg-muted opacity-0 group-hover/name:opacity-100 group-focus-visible/name:opacity-100"
        aria-hidden="true"
      />
    </button>
  );
}

/** Washes a player's panel for a moment: crimson as life is lost, green as it is gained. */
function LifeWash({ life }: { readonly life: number }) {
  const [track, setTrack] = useState({ life, way: '' });
  // A wash under way takes in the presses that follow: one per press would flash the panel.
  if (track.life !== life) setTrack({ life, way: track.way || (life < track.life ? 'hit' : 'heal') });
  return track.way ? (
    <span
      className="life-wash"
      data-way={track.way}
      aria-hidden="true"
      onAnimationEnd={() => setTrack((now) => ({ ...now, way: '' }))}
    />
  ) : null;
}

function PlayerPanel({
  player,
  game,
  decks,
  flipped,
  roll,
  round,
  starts,
  isWinner,
  onChange
}: {
  player: TablePlayer;
  game: TableGame;
  decks: Deck[];
  flipped: boolean;
  /** This player's D20 in the draw for who starts, while it lies on the table. */
  roll?: number;
  round: number;
  starts: boolean;
  isWinner: boolean;
  onChange: (next: TableGame) => void;
}) {
  const { t } = useTranslation();
  const out = isOut(player);
  const deck = decks.find(({ id }) => id === player.deckId);
  const art = deck && resolveDeckCoverArt(deck);
  const chooseDeck = (deckId: string) =>
    onChange({
      ...game,
      players: game.players.map((other) => (other.id === player.id ? { ...other, deckId: deckId || undefined } : other))
    });
  const opponents = game.players.filter((other) => other.id !== player.id);
  const showCommander = game.startingLife >= 40;
  const [countersOpen, setCountersOpen] = useState(false);
  const commanderTotal = Object.values(player.commanderDamage).reduce((sum, damage) => sum + damage, 0);
  // With three or four players a phone shows only the totals, and this line names what is not zero.
  const summary = [
    { label: t('lifeCounter.poison'), value: player.poison },
    { label: t('lifeCounter.energy'), value: player.energy },
    { label: t('lifeCounter.commander'), value: commanderTotal }
  ]
    .filter(({ value }) => value > 0)
    .map(({ label, value }) => `${label} ${value}`)
    .join(', ');

  return (
    <section
      aria-label={player.name}
      data-counters={countersOpen || undefined}
      data-cloth={deck ? deckCloth(deck.cards) : undefined}
      data-out={out || undefined}
      data-winner={isWinner || undefined}
      className={`life-player ${flipped ? 'max-sm:rotate-180' : ''}`}
    >
      {deck && art ? (
        <div className="life-art" aria-hidden="true">
          <img src={art} alt="" style={coverStyle(deck)} />
        </div>
      ) : null}
      <LifeWash life={player.life} />
      <LifeDrama player={player} isPlayerOut={out} isWinner={isWinner} />
      <div className="life-head">
        <PlayerName name={player.name} onRename={(name) => onChange(renamePlayer(game, player.id, name))} />
        {decks.length > 0 ? (
          <select
            className="life-deck"
            value={deck?.id ?? ''}
            onChange={(event) => chooseDeck(event.target.value)}
            aria-label={t('lifeCounter.deckOf', { name: player.name })}
          >
            <option value="">{t('lifeCounter.chooseDeck')}</option>
            {decks.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        ) : null}
        {starts ? <span className="life-starts">{t('lifeCounter.starts')}</span> : null}
      </div>

      {/* The life total fills the panel; each half is a big tap target for -1 / +1. */}
      <div className="life-score relative flex flex-1 items-center justify-center py-2">
        {roll ? (
          <RollingDie
            key={round}
            value={roll}
            className="life-die"
            data-highest={starts || undefined}
            role="img"
            aria-hidden={false}
            aria-label={t('lifeCounter.rolled', { value: roll })}
          />
        ) : null}
        {/* No fill on the halves: one painted under half the number split it in two (and
            stuck after a tap on touch screens). The sign fills instead. */}
        <LifeHalf
          sign={-1}
          label={t('lifeCounter.loseLife', { name: player.name })}
          onStep={(delta) => onChange(adjust(game, player.id, 'life', delta))}
        />
        <LifeFigure life={player.life} className="life-total pointer-events-none relative z-10 select-none" />
        <LifeHalf
          sign={1}
          label={t('lifeCounter.gainLife', { name: player.name })}
          onStep={(delta) => onChange(adjust(game, player.id, 'life', delta))}
        />
      </div>

      <button
        type="button"
        className="life-counters-toggle"
        aria-expanded={countersOpen}
        onClick={() => setCountersOpen((open) => !open)}
      >
        {summary || t('lifeCounter.counters')}
        <LuChevronRight aria-hidden="true" className={countersOpen ? '-rotate-90' : 'rotate-90'} />
      </button>
      <div className="life-counters flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {(['poison', 'energy'] as const).map((counter) => (
          <div key={counter} className="flex items-center gap-1.5">
            <StepButton
              label={t(`lifeCounter.remove.${counter}`, { name: player.name })}
              onClick={() => onChange(adjust(game, player.id, counter, -1))}
            >
              <LuMinus aria-hidden="true" />
            </StepButton>
            <span className="min-w-14 text-center text-fg-secondary">
              {t(`lifeCounter.${counter}`)} {player[counter]}
            </span>
            <StepButton
              label={t(`lifeCounter.add.${counter}`, { name: player.name })}
              onClick={() => onChange(adjust(game, player.id, counter, 1))}
            >
              <LuPlus aria-hidden="true" />
            </StepButton>
          </div>
        ))}
      </div>

      {showCommander ? (
        <div className="life-counters mt-2 flex flex-wrap gap-2 text-xs">
          {opponents.map((opponent) => (
            <div key={opponent.id} className="flex items-center rounded-md border border-line pl-2">
              <span className="text-fg-muted">{t('lifeCounter.commanderFrom', { name: opponent.name })}</span>
              <button
                type="button"
                onClick={() => onChange(adjustCommanderDamage(game, player.id, opponent.id, -1))}
                aria-label={t('lifeCounter.removeCommanderDamage', { name: player.name, source: opponent.name })}
                className="commander-step"
              >
                <LuMinus aria-hidden="true" />
              </button>
              <span className="min-w-5 text-center text-fg">{player.commanderDamage[opponent.id] ?? 0}</span>
              <button
                type="button"
                onClick={() => onChange(adjustCommanderDamage(game, player.id, opponent.id, 1))}
                aria-label={t('lifeCounter.addCommanderDamage', { name: player.name, source: opponent.name })}
                className="commander-step"
              >
                <LuPlus aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

/** The latest runs of life changes, newest first, folded under the plaques. */
function LifeHistory({ game }: { game: TableGame }) {
  const { t } = useTranslation();
  const entries = [...(game.history ?? [])].reverse();
  const nameOf = (id: number) => game.players.find((player) => player.id === id)?.name ?? '';
  const isBeside = useMediaQuery('(min-width: 1100px)');
  return (
    // Beside the plaques it stays open: there is room, and it settles who lost what.
    <details className="life-history" key={String(isBeside)} open={isBeside || undefined}>
      <summary tabIndex={isBeside ? -1 : undefined}>
        <LuChevronRight aria-hidden="true" className="life-history-mark" />
        {t('lifeCounter.history')}
      </summary>
      {entries.length === 0 ? (
        <p className="life-history-empty">{t('lifeCounter.historyEmpty')}</p>
      ) : (
        <ol>
          {entries.map((entry, index) => {
            const delta = entry.to - entry.from;
            return (
              <li key={`${entry.playerId}-${index}`}>
                {t('lifeCounter.historyEntry', {
                  name: nameOf(entry.playerId),
                  from: entry.from,
                  to: entry.to,
                  delta: delta < 0 ? `−${Math.abs(delta)}` : `+${delta}`
                })}
              </li>
            );
          })}
        </ol>
      )}
    </details>
  );
}

/**
 * Table mode, on the playmat: the felt, each player a parchment plaque in the book's double gilt
 * rule, the totals in gilt. A life counter for 2 to 4 players, with poison, energy and commander damage,
 * that keeps the screen awake while open. The game is kept locally, so closing the counter by
 * accident does not lose it.
 */
function LifeCounter({ onClose }: LifeCounterProps) {
  const { t } = useTranslation();
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  useEscapeKey(onClose, true);
  const keepsScreenOn = useWakeLock(true);
  const playerName = (index: number) => t('lifeCounter.playerName', { number: index + 1 });
  const [game, setGame] = useState<TableGame>(() => readStoredGame() ?? newGame(2, 20, playerName));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.tableGame, JSON.stringify(game));
    } catch {
      // Private mode: the game lives in memory only.
    }
  }, [game]);

  // Changing the player count or starting life starts a new game. Mid-game that wipes every
  // total, so it waits for a yes; before anything has moved it just happens.
  const [pendingRestart, setPendingRestart] = useState<{ playerCount: number; startingLife: number } | null>(null);

  const draw = useStarterDraw(game.players.map(({ id }) => id));
  const starter = game.players.find(({ id }) => id === draw.starterId);

  const standing = game.players.filter((player) => !isOut(player));
  const winner = standing.length === 1 ? standing[0] : undefined;

  const decks = useLiveQuery(() => db.decks.orderBy('createdAt').reverse().toArray(), []) ?? [];

  const [gameNumber, setGameNumber] = useState(0);
  const restart = (playerCount: number, startingLife: number) => {
    setGameNumber((number) => number + 1);
    draw.clear();
    // The next game is played with the same decks.
    setGame((previous) => {
      const next = newGame(playerCount, startingLife, playerName);
      return {
        ...next,
        players: next.players.map((player, index) => ({ ...player, deckId: previous.players[index]?.deckId }))
      };
    });
    setPendingRestart(null);
  };

  const requestRestart = (playerCount = game.players.length, startingLife = game.startingLife) => {
    if (isGameInProgress(game)) setPendingRestart({ playerCount, startingLife });
    else restart(playerCount, startingLife);
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="life-counter-title"
      className="life-counter fixed inset-0 z-[var(--z-modal)] flex flex-col gap-3 p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
          <h2 id="life-counter-title" className="font-display text-xl text-on-chrome">
            {t('lifeCounter.title')}
          </h2>
          {/* On a phone the close sits beside the title; from sm up it ends the controls row. */}
          <div className="sm:hidden">
            <button type="button" className="life-counter-close" onClick={onClose} aria-label={t('common.close')}>
              <LuX aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm text-fg-secondary">
            <span className="sr-only">{t('lifeCounter.players')}</span>
            <select
              value={game.players.length}
              onChange={(event) => requestRestart(Number(event.target.value))}
              className="h-9 rounded-lg border border-line-strong bg-surface-1 px-2 text-sm text-fg"
            >
              {PLAYER_COUNT_OPTIONS.map((count) => (
                <option key={count} value={count}>
                  {t('lifeCounter.playerCount', { count })}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-fg-secondary">
            <span className="sr-only">{t('lifeCounter.startingLife')}</span>
            <select
              value={game.startingLife}
              onChange={(event) => requestRestart(game.players.length, Number(event.target.value))}
              className="h-9 rounded-lg border border-line-strong bg-surface-1 px-2 text-sm text-fg"
            >
              {STARTING_LIFE_OPTIONS.map((life) => (
                <option key={life} value={life}>
                  {t('lifeCounter.lifeOption', { life })}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="secondary-button" onClick={() => requestRestart()}>
            <RestartIcon aria-hidden="true" />
            {t('lifeCounter.newGame')}
          </button>
          <button type="button" className="secondary-button" onClick={draw.run} disabled={draw.isRunning}>
            <D20Icon aria-hidden="true" />
            {t('lifeCounter.drawStarter')}
          </button>
          <span className="sr-only" role="status">
            {starter ? t('lifeCounter.starterIs', { name: starter.name }) : ''}
          </span>
          <div className="hidden sm:block">
            <button type="button" className="life-counter-close" onClick={onClose} aria-label={t('common.close')}>
              <LuX aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {winner && !pendingRestart ? (
        <GameResultBar
          key={gameNumber}
          game={game}
          decks={decks}
          winner={winner}
          starterId={draw.starterId}
          onNewGame={() => restart(game.players.length, game.startingLife)}
        />
      ) : null}

      {pendingRestart ? (
        <div
          role="group"
          aria-label={t('lifeCounter.newGame')}
          className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-surface-1 px-3 py-2 text-sm text-fg"
        >
          <p className="flex-1 min-w-[16rem]">{t('lifeCounter.confirmRestart')}</p>
          <div className="flex items-center gap-2">
            <button type="button" className="ghost-button" onClick={() => setPendingRestart(null)}>
              {t('lifeCounter.keepPlaying')}
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => restart(pendingRestart.playerCount, pendingRestart.startingLife)}
            >
              {t('lifeCounter.newGame')}
            </button>
          </div>
        </div>
      ) : null}

      <div
        // The margin and padding cancel out: they keep the plaques' outline inside the scroll box.
        className="life-grid -m-1 grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-1 sm:grid-cols-2"
        data-many={game.players.length > 2 || undefined}
        data-players={game.players.length}
      >
        {game.players.map((player, index) => (
          <PlayerPanel
            // A new game is a new panel: the old total is not a change to announce.
            key={`${gameNumber}-${player.id}`}
            player={player}
            game={game}
            decks={decks}
            // Face to face on a phone: the first player's panel reads from the other side.
            flipped={game.players.length === 2 && index === 0}
            roll={draw.rolls.get(player.id)}
            round={draw.round}
            starts={draw.starterId === player.id}
            isWinner={winner?.id === player.id}
            onChange={(next) => {
              draw.putDiceAway();
              setGame((previous) => withLifeHistory(previous, next));
            }}
          />
        ))}
      </div>

      <LifeHistory game={game} />

      {!keepsScreenOn ? <p className="text-xs text-on-chrome-muted">{t('lifeCounter.noWakeLock')}</p> : null}
    </div>
  );
}

export default LifeCounter;

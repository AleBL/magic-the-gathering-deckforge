import { ReactElement, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuArrowDownToLine, LuUndo2, LuX } from 'react-icons/lu';
import {
  CopyIcon,
  D20Icon,
  HandIcon,
  HeartIcon,
  PlayIcon,
  ShuffleIcon,
  SkullIcon,
  SparkleIcon,
  TappedIcon
} from '../icons';
import { LogEntry, LogKind } from '../../types/Playtest';
import { usePlaytestContext } from './PlaytestContext';
import { dispatchToast } from '../../utils/toastHelper';
import { useMountTransition } from '../../hooks/useMountTransition';
import { useEscapeKey } from '../../hooks/useEscapeKey';

const KIND_ICON: Record<LogKind, ReactElement> = {
  draw: <LuArrowDownToLine />,
  play: <PlayIcon />,
  cast: <SparkleIcon />,
  shuffle: <ShuffleIcon />,
  grave: <SkullIcon />,
  tap: <TappedIcon />,
  undo: <LuUndo2 />,
  hand: <HandIcon />
};
const iconOf = ({ life, kind }: LogEntry) => (life ? <HeartIcon /> : kind ? KIND_ICON[kind] : <D20Icon />);

/** The entries under the turn they happened in, the latest first. A cleared log starts mid-game. */
function byTurn(log: LogEntry[], currentTurn: number) {
  const next = log.find((entry) => entry.turn)?.turn;
  const turns = [{ turn: next ? next - 1 : currentTurn, entries: [] as LogEntry[] }];
  for (const entry of log) {
    if (entry.turn) turns.push({ turn: entry.turn, entries: [] });
    else turns[turns.length - 1].entries.push(entry);
  }
  return turns
    .filter(({ entries }, index) => index > 0 || entries.length > 0)
    .reverse()
    .map(({ turn, entries }) => ({ turn, entries: entries.reverse() }));
}

function LogTurns({ log, turn: currentTurn }: { readonly log: LogEntry[]; readonly turn: number }) {
  const { t } = useTranslation();
  const turns = byTurn(log, currentTurn);
  return turns.map(({ turn, entries }, index) => (
    // Counted from the first turn: an undone turn is played again under the same number.
    <section key={turns.length - index} className="log-turn">
      <h5>
        {t('playtest.turnLabel', { turn })}
        {index === 0 ? <small>{t('playtest.logNow')}</small> : null}
      </h5>
      <ol>
        {entries.map((entry) => (
          <li key={entry.id} title={entry.timestamp}>
            <span aria-hidden="true">{iconOf(entry)}</span>
            {entry.text}
          </li>
        ))}
      </ol>
    </section>
  ));
}

export function PlaytestLog() {
  const { t } = useTranslation();
  const { isLogOpen, gameLog, setGameLog, setIsLogOpen, turn } = usePlaytestContext();
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleCopyLog = () => {
    if (gameLog.length === 0) return;
    const text = gameLog.map((entry) => `[${entry.timestamp}] ${entry.text}`).join('\n');
    navigator.clipboard?.writeText(text);
    dispatchToast(t('playtest.logCopied'), 'success');
  };

  // Keep the newest entry (rendered at the top) in view as actions come in.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [gameLog.length]);

  const { shouldRender, isClosing } = useMountTransition(isLogOpen);
  // No focus trap here on purpose: isLogOpen defaults to true on desktop
  // (persistent sidebar, not a true modal), so autofocus-on-open would
  // steal focus from the game board every time the simulator mounts.
  useEscapeKey(() => setIsLogOpen(false), shouldRender);

  if (!shouldRender) return null;

  return (
    <>
      {/* Mobile backdrop — tap outside to close the drawer */}
      <button
        type="button"
        aria-label={t('playtest.toggleLogPanel')}
        onClick={() => setIsLogOpen(false)}
        className={`xl:hidden fixed inset-0 z-[var(--z-playtest-dialog)] bg-slate-950/50 backdrop-blur-sm cursor-default ${isClosing ? 'motion-overlay-closing' : 'animate-fadeIn'}`}
      />
      <div
        className={`fixed inset-y-0 right-0 z-[var(--z-playtest-dialog)] w-80 max-w-[85vw] bg-surface-1 shadow-2xl xl:static xl:inset-auto xl:z-auto xl:w-72 xl:max-w-none xl:shadow-none border-l border-line flex flex-col h-full shrink-0 no-active-scale ${isClosing ? 'motion-drawer-closing' : 'animate-drawerEnter'}`}
      >
        <div className="px-3.5 pt-4 pb-2 flex justify-between items-center gap-3">
          <h4 className="rule-heading font-display flex-1 select-none">{t('playtest.playtestLog')}</h4>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCopyLog}
              title={t('playtest.copyLog')}
              aria-label={t('playtest.copyLog')}
              className="relative touch-hitarea -m-1.5 p-1.5 rounded-md text-fg-muted hover:text-accent hover:bg-surface-2 transition-colors cursor-pointer"
            >
              <CopyIcon className="text-xs" />
            </button>
            <button
              type="button"
              onClick={() => setGameLog([])}
              className="relative touch-hitarea text-xs text-fg-muted hover:text-danger transition-colors font-semibold cursor-pointer"
            >
              {t('playtest.clearLog')}
            </button>
            <button
              type="button"
              onClick={() => setIsLogOpen(false)}
              aria-label={t('playtest.toggleLogPanel')}
              className="relative touch-hitarea xl:hidden text-fg-muted hover:text-fg-secondary transition-colors cursor-pointer"
            >
              <LuX className="text-xs" />
            </button>
          </div>
        </div>
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 pb-3.5 pt-0.5 select-text">
          {gameLog.length === 0 ? (
            <p className="text-fg-muted text-center py-8 select-none">{t('playtest.playtestLogEmpty')}</p>
          ) : (
            <LogTurns log={gameLog} turn={turn} />
          )}
        </div>
      </div>
    </>
  );
}

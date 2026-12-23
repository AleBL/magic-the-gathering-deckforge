import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCopy, LuX } from 'react-icons/lu';
import { usePlaytestContext } from './PlaytestContext';
import { dispatchToast } from '../../utils/toastHelper';
import { useMountTransition } from '../../hooks/useMountTransition';
import { useEscapeKey } from '../../hooks/useEscapeKey';

export function PlaytestLog() {
  const { t } = useTranslation();
  const { isLogOpen, gameLog, setGameLog, setIsLogOpen } = usePlaytestContext();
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
              <LuCopy className="text-xs" />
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
            [...gameLog].reverse().map((log) => (
              <div
                key={log.id}
                className="flex items-baseline justify-between gap-2.5 py-2 border-b border-dotted border-line-strong"
              >
                <span className="font-book text-base leading-snug text-fg break-words lining-nums">{log.text}</span>
                <span className="shrink-0 text-xs text-fg-muted tabular-nums select-none">{log.timestamp}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}

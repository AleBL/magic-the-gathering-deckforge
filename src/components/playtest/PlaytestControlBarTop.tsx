import { useTranslation } from 'react-i18next';
import {
  LuCheck,
  LuEye,
  LuFileText,
  LuInbox,
  LuKeyboard,
  LuMinus,
  LuPlus,
  LuRedo2,
  LuScanEye,
  LuSkull,
  LuUndo2,
  LuX
} from 'react-icons/lu';
import { usePlaytestContext } from './PlaytestContext';

export function PlaytestControlBarTop({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const {
    handleUndo,
    handleRedo,
    canUndo,
    canRedo,
    lifeTotal,
    setLifeTotal,
    isMulliganPhase,
    turn,
    mulligans,
    setPileExplorerConfig,
    setIsShortcutsOpen,
    library,
    hand,
    graveyard,
    isLogOpen,
    setIsLogOpen,
    setScrySurveilPrompt
  } = usePlaytestContext();

  return (
    <div className="relative bg-surface-1 border-b-4 border-double border-gilt p-2 sm:p-4 shrink-0 z-50">
      <div className="flex justify-between items-center max-w-7xl mx-auto w-full pr-8">
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          {/* Untap all and Next turn live in the bottom bar (and on U and T); having them in
              both bars made two places to look for the same thing. */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              title={`${t('playtest.undo')} (Ctrl+Z)`}
              className="w-11 h-11 sm:w-7 sm:h-7 rounded-lg bg-surface-2 border border-line text-fg-secondary flex items-center justify-center hover:bg-surface-3 transition disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-xs"
            >
              <LuUndo2 />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              title={`${t('playtest.redo')} (Ctrl+Y)`}
              className="w-11 h-11 sm:w-7 sm:h-7 rounded-lg bg-surface-2 border border-line text-fg-secondary flex items-center justify-center hover:bg-surface-3 transition disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-xs"
            >
              <LuRedo2 />
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <span className="font-display text-[15px] tracking-[0.05em] text-fg-secondary max-sm:sr-only">
              {t('playtest.life')}
            </span>
            <button
              type="button"
              onClick={() => setLifeTotal((prev: number) => prev - 1)}
              aria-label={t('playtest.loseLife')}
              title={t('playtest.loseLife')}
              className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-surface-1 text-fg-secondary border border-line-strong flex items-center justify-center hover:bg-surface-2 hover:text-fg transition text-xs cursor-pointer"
            >
              <LuMinus className="text-sm" />
            </button>
            {/* Critical life turns the figure crimson: a colour on the number, where the eye already
                is, instead of a red wash over the table (DESIGN: no radial washes). */}
            <span
              className={`font-decor text-[32px] leading-none min-w-[2ch] text-center select-none transition-colors duration-200 ${
                lifeTotal <= 5 ? 'text-danger' : 'text-gilt'
              }`}
              aria-live="polite"
            >
              {lifeTotal}
            </span>
            <button
              type="button"
              onClick={() => setLifeTotal((prev: number) => prev + 1)}
              aria-label={t('playtest.gainLife')}
              title={t('playtest.gainLife')}
              className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-surface-1 text-fg-secondary border border-line-strong flex items-center justify-center hover:bg-surface-2 hover:text-fg transition text-xs cursor-pointer"
            >
              <LuPlus className="text-sm" />
            </button>
          </div>

          {!isMulliganPhase && (
            <div className="hidden sm:flex items-center ml-1">
              <span className="font-display text-xl tracking-[0.05em] text-accent">
                {t('playtest.turnLabel', { turn })}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-4">
          <div className="hidden lg:flex items-center gap-5 text-sm font-medium text-fg-secondary">
            <button
              type="button"
              onClick={() => setPileExplorerConfig({ title: t('playtest.library'), pile: 'library' })}
              className="flex items-center gap-1.5 hover:text-accent transition-colors cursor-pointer"
              title={t('playtest.viewLibrary')}
            >
              <LuInbox className="text-fg-muted" />
              {t('playtest.library')}:{' '}
              <strong className="font-display text-xl text-gilt ml-0.5">{library.length}</strong>
            </button>
            <span className="flex items-center gap-1.5">
              <LuCheck className="text-fg-muted" />
              {t('playtest.hand')}: <strong className="font-display text-xl text-gilt ml-0.5">{hand.length}</strong>
            </span>
            <button
              type="button"
              onClick={() => setPileExplorerConfig({ title: t('playtest.graveyard'), pile: 'graveyard' })}
              className="flex items-center gap-1.5 hover:text-accent transition-colors cursor-pointer"
              title={t('playtest.viewGraveyard')}
            >
              <LuSkull className="text-fg-muted" />
              {t('playtest.graveyard')}:{' '}
              <strong className="font-display text-xl text-gilt ml-0.5">{graveyard.length}</strong>
            </button>
            {mulligans > 0 && (
              <span className="bg-warning-soft text-warning border border-warning/40 px-2 py-0.5 rounded-full">
                {t('playtest.mulliganCount')}: <strong>{mulligans}</strong>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsLogOpen((prev: boolean) => !prev)}
            title={t('playtest.toggleLogPanel')}
            aria-pressed={isLogOpen}
            className={`max-sm:hidden min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-lg border flex items-center justify-center gap-1.5 text-sm font-medium transition-colors cursor-pointer min-w-[44px] ${
              isLogOpen
                ? 'bg-select-soft border-select text-fg'
                : 'bg-surface-1 border-line-strong text-fg hover:bg-surface-2'
            }`}
          >
            <LuFileText className={`text-sm shrink-0 ${isLogOpen ? 'text-select' : 'text-gilt'}`} />
            <span className="hidden md:inline font-semibold">{t('playtest.playtestLog')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsShortcutsOpen((prev: boolean) => !prev)}
            title={`${t('playtest.shortcuts')} (?)`}
            className="max-sm:hidden min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-lg border flex items-center justify-center gap-1.5 text-sm font-medium transition-colors cursor-pointer min-w-[44px] bg-surface-1 border-line-strong text-fg hover:bg-surface-2"
          >
            <LuKeyboard className="text-sm shrink-0 text-gilt" />
            <span className="hidden md:inline">{t('playtest.shortcuts')}</span>
          </button>

          {/* On a phone scry, surveil, the log and the shortcuts are in the Actions sheet. */}
          <div className="flex gap-2 max-sm:hidden">
            <button
              type="button"
              onClick={() => setScrySurveilPrompt({ type: 'scry' })}
              className="min-h-[44px] sm:min-h-0 sm:h-9 min-w-[44px] px-3 rounded-lg border flex items-center justify-center gap-1.5 text-sm font-medium transition-colors cursor-pointer bg-surface-1 border-line-strong text-fg hover:bg-surface-2"
            >
              <LuEye className="text-sm shrink-0 text-gilt" />
              <span className="max-sm:sr-only">{t('playtest.scry')}</span>
            </button>
            <button
              type="button"
              onClick={() => setScrySurveilPrompt({ type: 'surveil' })}
              className="min-h-[44px] sm:min-h-0 sm:h-9 min-w-[44px] px-3 rounded-lg border flex items-center justify-center gap-1.5 text-sm font-medium transition-colors cursor-pointer bg-surface-1 border-line-strong text-fg hover:bg-surface-2"
            >
              <LuScanEye className="text-sm shrink-0 text-gilt" />
              <span className="max-sm:sr-only">{t('playtest.surveil')}</span>
            </button>
          </div>
        </div>
      </div>
      {/* On a phone the counts the wide bar spreads out, in one line under it. */}
      <p className="sm:hidden mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm text-fg-secondary">
        <span>
          {t('playtest.turnLabel', { turn: '' }).trim()} <strong className="playtest-count">{turn}</strong>
        </span>
        <span>
          {t('playtest.library')} <strong className="playtest-count">{library.length}</strong>
        </span>
        <span>
          {t('playtest.hand')} <strong className="playtest-count">{hand.length}</strong>
        </span>
        <span>
          {t('playtest.graveyard')} <strong className="playtest-count">{graveyard.length}</strong>
        </span>
      </p>

      <button
        type="button"
        onClick={onClose}
        aria-label={t('common.close')}
        title={t('common.close')}
        className="absolute top-3 right-3 text-fg-muted hover:text-fg-secondary p-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-lg hover:bg-surface-2 transition cursor-pointer z-50 bg-surface-1/80 backdrop-blur shadow"
      >
        <LuX />
      </button>
    </div>
  );
}

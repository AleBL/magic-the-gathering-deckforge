import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuMinus, LuPlus } from 'react-icons/lu';
import { CloseButton } from '../ui/Dialog';
import {
  EyeIcon,
  HandIcon,
  KeyboardIcon,
  OrbIcon,
  PileIcon,
  RedoIcon,
  ScrollIcon,
  SkullIcon,
  UndoIcon
} from '../icons';
import { usePlaytestContext } from './PlaytestContext';
import { LifeFigure } from '../ui/LifeFigure';

interface BarButtonProps {
  icon: IconType;
  title: string;
  onClick: () => void;
  isPressed?: boolean;
  children: ReactNode;
}

function BarButton({ icon: Icon, title, onClick, isPressed, children }: BarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={isPressed}
      className={`max-sm:hidden h-9 min-w-[44px] px-3 rounded-lg border flex items-center justify-center gap-1.5 text-sm font-medium transition-colors cursor-pointer text-fg ${
        isPressed ? 'bg-select-soft border-select' : 'bg-surface-1 border-line-strong hover:bg-surface-2'
      }`}
    >
      <Icon className={`text-sm shrink-0 ${isPressed ? 'text-select' : 'text-gilt'}`} />
      {children}
    </button>
  );
}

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
    setOpenPile,
    setIsShortcutsOpen,
    library,
    hand,
    graveyard,
    isLogOpen,
    setIsLogOpen,
    setScrySurveilPrompt
  } = usePlaytestContext();

  return (
    <div className="relative bg-surface-1 border-b-4 border-double border-gilt-line p-2 sm:p-4 shrink-0 z-50">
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
              className="icon-button"
            >
              <UndoIcon />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              title={`${t('playtest.redo')} (Ctrl+Y)`}
              className="icon-button"
            >
              <RedoIcon />
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <span className="font-display text-[length:calc(1rem*var(--text-k))] tracking-[0.05em] text-fg-secondary max-sm:sr-only">
              {t('playtest.life')}
            </span>
            <button
              type="button"
              onClick={() => setLifeTotal((life) => life - 1)}
              aria-label={t('playtest.loseLife')}
              title={t('playtest.loseLife')}
              className="step-coin"
            >
              <LuMinus className="text-sm" />
            </button>
            {/* Critical life turns the figure crimson: a colour on the number, where the eye already
                is, instead of a red wash over the table (DESIGN: no radial washes). */}
            <LifeFigure life={lifeTotal} className="text-[length:calc(2rem*var(--text-k))] min-w-[2ch] select-none" />
            <button
              type="button"
              onClick={() => setLifeTotal((life) => life + 1)}
              aria-label={t('playtest.gainLife')}
              title={t('playtest.gainLife')}
              className="step-coin"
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
          <div className="hidden xl:flex items-center gap-5 text-sm font-medium text-fg-secondary">
            <button
              type="button"
              onClick={() => setOpenPile('library')}
              className="flex items-center gap-1.5 hover:text-accent transition-colors cursor-pointer"
              title={t('playtest.viewLibrary')}
            >
              <PileIcon className="text-fg-muted" />
              {t('playtest.library')}:{' '}
              <strong className="font-display text-xl text-gilt ml-0.5">{library.length}</strong>
            </button>
            <span className="flex items-center gap-1.5">
              <HandIcon className="text-fg-muted" />
              {t('playtest.hand')}: <strong className="font-display text-xl text-gilt ml-0.5">{hand.length}</strong>
            </span>
            <button
              type="button"
              onClick={() => setOpenPile('graveyard')}
              className="flex items-center gap-1.5 hover:text-accent transition-colors cursor-pointer"
              title={t('playtest.viewGraveyard')}
            >
              <SkullIcon className="text-fg-muted" />
              {t('playtest.graveyard')}:{' '}
              <strong className="font-display text-xl text-gilt ml-0.5">{graveyard.length}</strong>
            </button>
            {mulligans > 0 && (
              <span className="bg-warning-soft text-warning border border-warning/40 px-2 py-0.5 rounded-full">
                {t('playtest.mulliganCount')}: <strong>{mulligans}</strong>
              </span>
            )}
          </div>

          {/* On a phone the log, the shortcuts, scry and surveil are in the Actions sheet. */}
          <BarButton
            icon={ScrollIcon}
            title={t('playtest.toggleLogPanel')}
            onClick={() => setIsLogOpen((isOpen) => !isOpen)}
            isPressed={isLogOpen}
          >
            <span className="hidden md:inline font-semibold">{t('playtest.playtestLog')}</span>
          </BarButton>
          <BarButton
            icon={KeyboardIcon}
            title={`${t('playtest.shortcuts')} (?)`}
            onClick={() => setIsShortcutsOpen((isOpen) => !isOpen)}
          >
            <span className="hidden md:inline">{t('playtest.shortcuts')}</span>
          </BarButton>
          <div className="flex gap-2 max-sm:hidden">
            <BarButton icon={OrbIcon} title={t('playtest.scryHint')} onClick={() => setScrySurveilPrompt('scry')}>
              {t('playtest.scry')}
            </BarButton>
            <BarButton icon={EyeIcon} title={t('playtest.surveilHint')} onClick={() => setScrySurveilPrompt('surveil')}>
              {t('playtest.surveil')}
            </BarButton>
          </div>
        </div>
      </div>
      {/* On a phone the counts the wide bar spreads out, in one line under it. */}
      <p className="sm:hidden mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm text-fg-secondary">
        {[
          [t('playtest.turnLabel', { turn: '' }).trim(), turn],
          [t('playtest.library'), library.length],
          [t('playtest.hand'), hand.length],
          [t('playtest.graveyard'), graveyard.length]
        ].map(([label, count]) => (
          <span key={label}>
            {label} <strong className="playtest-count">{count}</strong>
          </span>
        ))}
      </p>

      <CloseButton onClick={onClose} title={t('common.close')} className="absolute top-3 right-3" />
    </div>
  );
}

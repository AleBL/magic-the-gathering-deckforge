import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuArrowRight, LuEllipsis, LuPlus } from 'react-icons/lu';
import { EyeIcon, OrbIcon, PileIcon, RefreshIcon, RestartIcon, ScrollIcon, ShuffleIcon, UntapIcon } from '../icons';
import { useState } from 'react';
import { usePlaytestContext } from './PlaytestContext';
import { Card } from '../../types/Card';
import useDialog from '../../hooks/useDialog';
import CustomDialog from '../ui/CustomDialog';
import { CloseButton, Dialog } from '../ui/Dialog';

interface PlaytestAction {
  icon: IconType;
  label: string;
  run: () => void;
  disabled?: boolean;
  /** The key that does the same. */
  shortcut?: string;
}

/** The playtest's tools on a phone, each with its name, in a sheet over the bottom of the table. */
function PlaytestActionsSheet({ actions, onClose }: { actions: PlaytestAction[]; onClose: () => void }) {
  const { t } = useTranslation();

  return (
    <Dialog
      onClose={onClose}
      overlayClassName="playtest-actions-backdrop"
      className="playtest-actions-sheet"
      aria-labelledby="playtest-actions-title"
    >
      <div className="flex items-center justify-between pb-2">
        <h2 id="playtest-actions-title" className="section-label">
          {t('playtest.actions')}
        </h2>
        <CloseButton onClick={onClose} />
      </div>
      <ul className="grid grid-cols-2 gap-2">
        {actions.map(({ icon: Icon, label, run, disabled }) => (
          <li key={label}>
            <button
              type="button"
              className="playtest-action"
              disabled={disabled}
              onClick={() => {
                onClose();
                run();
              }}
            >
              <Icon className="text-gilt shrink-0" aria-hidden="true" />
              {label}
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

const KEY_CLASSES =
  'hidden sm:inline-flex sm:max-xl:hidden pointer-coarse:hidden items-center justify-center min-w-5 h-5 px-1 rounded border text-xs font-medium leading-none';

const TOOL_CLASSES =
  'min-h-11 min-w-11 justify-center px-3 text-sm font-medium flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer';

export function PlaytestControlBarBottom({ deckCards }: { deckCards: Card[] }) {
  const { t } = useTranslation();
  const {
    handleNextTurn,
    handleDrawCard,
    handleShuffleLibrary,
    handleUntapAll,
    setIsTokenModalOpen,
    handleMulligan,
    isNextMulliganFree,
    startSimulation,
    isMulliganPhase,
    isHandOffered,
    hasProgress,
    library,
    battlefield,
    setScrySurveilPrompt,
    setIsLogOpen
  } = usePlaytestContext();
  const [isActionsOpen, setIsActionsOpen] = useState(false);
  const { dialogState, showConfirm, closeDialog } = useDialog();

  // Mulligan and Restart wipe the table; in the middle of a game they ask first.
  const guarded = (action: () => void, title: string, message: string, label: string) => () => {
    if (hasProgress) showConfirm(title, message, action, 'warning', label);
    else action();
  };
  const requestMulligan = guarded(
    handleMulligan,
    t('playtest.mulliganConfirmTitle'),
    t(isNextMulliganFree ? 'playtest.mulliganConfirmFree' : 'playtest.mulliganConfirmMessage'),
    t('playtest.mulligan')
  );
  const requestRestart = guarded(
    startSimulation,
    t('playtest.restartConfirmTitle'),
    t('playtest.restartConfirmMessage'),
    t('playtest.resetSimulator')
  );

  const turnMoves: PlaytestAction[] = [
    {
      icon: PileIcon,
      label: t('playtest.drawCard'),
      shortcut: 'D',
      run: handleDrawCard,
      disabled: library.length === 0 || isMulliganPhase
    },
    {
      icon: ShuffleIcon,
      label: t('playtest.shuffle'),
      shortcut: 'S',
      run: handleShuffleLibrary,
      disabled: library.length === 0 || isMulliganPhase
    },
    {
      icon: UntapIcon,
      label: t('playtest.untapAll'),
      shortcut: 'U',
      run: handleUntapAll,
      disabled: battlefield.length === 0 || isMulliganPhase
    },
    {
      icon: LuPlus,
      label: t('tokens.summonToken'),
      shortcut: 'F',
      run: () => setIsTokenModalOpen(true),
      disabled: isMulliganPhase
    }
  ];
  const newHands: PlaytestAction[] = [
    {
      icon: RefreshIcon,
      label: t('playtest.mulligan'),
      run: requestMulligan,
      disabled: deckCards.length === 0 || isMulliganPhase
    },
    { icon: RestartIcon, label: t('playtest.resetSimulator'), run: requestRestart }
  ];

  return (
    <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
      <div className="flex flex-wrap items-center gap-2 xl:gap-3.5">
        <button
          type="button"
          onClick={handleNextTurn}
          disabled={isMulliganPhase}
          // One primary at a time: while the hand's question is open, keeping it is the action.
          className={`${isHandOffered ? 'secondary-button' : 'primary-button'} min-h-11 px-4 xl:px-6 text-base gap-2 disabled:opacity-40 disabled:cursor-not-allowed`}
          title={`${t('playtest.nextTurn')} (T)`}
        >
          <LuArrowRight className="text-sm" />
          {t('playtest.nextTurn')}
          <kbd aria-hidden="true" className={`${KEY_CLASSES} border-current/60`}>
            T
          </kbd>
        </button>

        {/* On a phone the tools are named, in a sheet: as a row of bare icons they could not be
            told apart. */}
        <button
          type="button"
          className="sm:hidden secondary-button min-h-11 px-4"
          onClick={() => setIsActionsOpen(true)}
        >
          <LuEllipsis aria-hidden="true" />
          {t('playtest.actions')}
        </button>

        {/* One group: the moves of a turn, joined. */}
        <div className="max-sm:hidden flex flex-nowrap gap-0">
          {turnMoves.map(({ icon: Icon, label, shortcut, run, disabled }) => (
            <button
              key={label}
              type="button"
              onClick={run}
              disabled={disabled}
              title={`${label} (${shortcut})`}
              className={`${TOOL_CLASSES} relative focus-visible:z-10 bg-surface-1 hover:bg-surface-2 border border-line-strong text-fg -ml-px first:ml-0 first:rounded-l-lg last:rounded-r-lg`}
            >
              <Icon className="text-sm text-gilt" />
              {label}
              <kbd aria-hidden="true" className={`${KEY_CLASSES} border-line-strong bg-surface-2 text-fg-muted`}>
                {shortcut}
              </kbd>
            </button>
          ))}
        </div>
      </div>

      <div className="max-sm:hidden flex items-center gap-1">
        {newHands.map(({ icon: Icon, label, run, disabled }) => (
          <button
            key={label}
            type="button"
            onClick={run}
            disabled={disabled}
            className={`${TOOL_CLASSES} rounded-xl text-fg-secondary hover:bg-surface-3 hover:text-fg`}
          >
            <Icon className="text-sm" />
            {label}
          </button>
        ))}
      </div>
      {isActionsOpen ? (
        <PlaytestActionsSheet
          onClose={() => setIsActionsOpen(false)}
          actions={[
            ...turnMoves,
            { icon: OrbIcon, label: t('playtest.scry'), run: () => setScrySurveilPrompt('scry') },
            { icon: EyeIcon, label: t('playtest.surveil'), run: () => setScrySurveilPrompt('surveil') },
            { icon: ScrollIcon, label: t('playtest.playtestLog'), run: () => setIsLogOpen((isOpen) => !isOpen) },
            ...newHands
          ]}
        />
      ) : null}
      <CustomDialog {...dialogState} onCancel={closeDialog} overPlaytest />
    </div>
  );
}

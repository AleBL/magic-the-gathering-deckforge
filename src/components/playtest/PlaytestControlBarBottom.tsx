import { useTranslation } from 'react-i18next';
import {
  LuArrowRight,
  LuDices,
  LuEllipsis,
  LuEye,
  LuFileText,
  LuLayers,
  LuPlus,
  LuRefreshCw,
  LuScanEye,
  LuUndo2,
  LuX
} from 'react-icons/lu';
import { useState } from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { usePlaytestContext } from './PlaytestContext';
import { useRipple } from '../../hooks/useRipple';
import { Card } from '../../types/Card';
import useDialog from '../../hooks/useDialog';
import CustomDialog from '../ui/CustomDialog';

interface PlaytestAction {
  key: string;
  icon: typeof LuX;
  label: string;
  run: () => void;
  disabled?: boolean;
}

/** The playtest's tools on a phone, each with its name, in a sheet over the bottom of the table. */
function PlaytestActionsSheet({ actions, onClose }: { actions: PlaytestAction[]; onClose: () => void }) {
  const { t } = useTranslation();
  const sheetRef = useFocusTrap<HTMLDivElement>(true);
  useEscapeKey(onClose);

  return (
    <div
      className="playtest-actions-backdrop"
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={sheetRef}
        className="playtest-actions-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="playtest-actions-title"
      >
        <div className="flex items-center justify-between pb-2">
          <h2 id="playtest-actions-title" className="section-label">
            {t('playtest.actions')}
          </h2>
          <button type="button" className="playtest-actions-close" onClick={onClose} aria-label={t('common.close')}>
            <LuX aria-hidden="true" />
          </button>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {actions.map(({ key, icon: Icon, label, run, disabled }) => (
            <li key={key}>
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
      </div>
    </div>
  );
}

export function PlaytestControlBarBottom({ deckCards }: { deckCards: Card[] }) {
  const { t } = useTranslation();
  const createRipple = useRipple();
  const {
    handleNextTurn,
    handleDrawCard,
    handleShuffleLibrary,
    handleUntapAll,
    setIsTokenModalOpen,
    handleMulligan,
    startSimulation,
    isMulliganPhase,
    library,
    battlefield,
    graveyard,
    exile,
    turn,
    setScrySurveilPrompt,
    setIsLogOpen
  } = usePlaytestContext();
  const [isActionsOpen, setIsActionsOpen] = useState(false);
  const { dialogState, showConfirm, closeDialog } = useDialog();

  // Mulligan and Restart wipe the table; in the middle of a game they ask first.
  const hasProgress = turn > 1 || battlefield.length > 0 || graveyard.length > 0 || exile.length > 0;
  const guarded = (action: () => void, title: string, message: string, label: string) => () => {
    if (!hasProgress) {
      action();
      return;
    }
    showConfirm(title, message, action, 'warning', label);
  };
  const requestMulligan = guarded(
    handleMulligan,
    t('playtest.mulliganConfirmTitle'),
    t('playtest.mulliganConfirmMessage'),
    t('playtest.mulligan')
  );
  const requestRestart = guarded(
    startSimulation,
    t('playtest.restartConfirmTitle'),
    t('playtest.restartConfirmMessage'),
    t('playtest.resetSimulator')
  );

  return (
    <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3.5">
        <button
          type="button"
          onClick={(event) => {
            createRipple(event);
            handleNextTurn();
          }}
          disabled={isMulliganPhase}
          className="ripple-container primary-button min-h-11 px-6 text-base gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          title={`${t('playtest.nextTurn')} (T)`}
        >
          <LuArrowRight className="text-sm" />
          {t('playtest.nextTurn')}
          <kbd
            aria-hidden="true"
            className="hidden sm:inline-flex pointer-coarse:hidden items-center justify-center min-w-5 h-5 px-1 rounded border border-on-primary/60 text-xs font-medium leading-none text-on-primary"
          >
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
          <button
            type="button"
            onClick={(event) => {
              createRipple(event);
              handleDrawCard();
            }}
            disabled={library.length === 0 || isMulliganPhase}
            className="ripple-container relative focus-visible:z-10 min-h-11 min-w-11 justify-center px-3 sm:px-4 bg-surface-1 hover:bg-surface-2 border border-line-strong text-fg font-medium text-sm flex items-center gap-1.5 rounded-xl sm:rounded-none sm:-ml-px sm:first:ml-0 sm:first:rounded-l-lg sm:last:rounded-r-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            title={`${t('playtest.drawCard')} (D)`}
          >
            <LuLayers className="text-sm text-gilt" />
            <span className="max-sm:sr-only">{t('playtest.drawCard')}</span>
            <kbd
              aria-hidden="true"
              className="hidden sm:inline-flex pointer-coarse:hidden items-center justify-center min-w-5 h-5 px-1 rounded border border-line-strong bg-surface-2 text-xs font-medium leading-none text-fg-muted"
            >
              D
            </kbd>
          </button>

          <button
            type="button"
            onClick={(event) => {
              createRipple(event);
              handleShuffleLibrary();
            }}
            disabled={library.length === 0 || isMulliganPhase}
            className="ripple-container relative focus-visible:z-10 min-h-11 min-w-11 justify-center px-3 sm:px-4 bg-surface-1 hover:bg-surface-2 border border-line-strong text-fg font-medium text-sm flex items-center gap-1.5 rounded-xl sm:rounded-none sm:-ml-px sm:first:ml-0 sm:first:rounded-l-lg sm:last:rounded-r-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            title={`${t('playtest.shuffle')} (S)`}
          >
            <LuDices className="text-sm text-gilt" />
            <span className="max-sm:sr-only">{t('playtest.shuffle')}</span>
            <kbd
              aria-hidden="true"
              className="hidden sm:inline-flex pointer-coarse:hidden items-center justify-center min-w-5 h-5 px-1 rounded border border-line-strong bg-surface-2 text-xs font-medium leading-none text-fg-muted"
            >
              S
            </kbd>
          </button>

          <button
            type="button"
            onClick={(event) => {
              createRipple(event);
              handleUntapAll();
            }}
            disabled={battlefield.length === 0 || isMulliganPhase}
            className="ripple-container relative focus-visible:z-10 min-h-11 min-w-11 justify-center px-3 sm:px-4 bg-surface-1 hover:bg-surface-2 border border-line-strong text-fg font-medium text-sm flex items-center gap-1.5 rounded-xl sm:rounded-none sm:-ml-px sm:first:ml-0 sm:first:rounded-l-lg sm:last:rounded-r-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <LuRefreshCw className="text-sm text-gilt" />
            <span className="max-sm:sr-only">{t('playtest.untapAll')}</span>
          </button>

          <button
            type="button"
            onClick={(event) => {
              createRipple(event);
              setIsTokenModalOpen(true);
            }}
            disabled={isMulliganPhase}
            className="ripple-container relative focus-visible:z-10 min-h-11 min-w-11 justify-center px-3 sm:px-4 bg-surface-1 hover:bg-surface-2 border border-line-strong text-fg font-medium text-sm flex items-center gap-1.5 rounded-xl sm:rounded-none sm:-ml-px sm:first:ml-0 sm:first:rounded-l-lg sm:last:rounded-r-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <LuPlus className="text-sm text-gilt" />
            <span className="max-sm:sr-only">{t('tokens.summonToken')}</span>
          </button>
        </div>
      </div>

      <div className="max-sm:hidden flex items-center gap-1">
        <button
          type="button"
          onClick={(event) => {
            createRipple(event);
            requestMulligan();
          }}
          disabled={deckCards.length === 0 || isMulliganPhase}
          className="ripple-container min-h-11 min-w-11 justify-center px-3 sm:px-4 rounded-xl text-sm font-medium text-fg-secondary hover:bg-surface-3 hover:text-fg flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <LuUndo2 className="text-sm rotate-90" />
          <span className="max-sm:sr-only">{t('playtest.mulligan')}</span>
        </button>
        <button
          type="button"
          onClick={(event) => {
            createRipple(event);
            requestRestart();
          }}
          className="ripple-container min-h-11 min-w-11 justify-center px-3 sm:px-4 rounded-xl text-sm font-medium text-fg-secondary hover:bg-surface-3 hover:text-fg flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <LuUndo2 className="text-sm" />
          <span className="max-sm:sr-only">{t('playtest.resetSimulator')}</span>
        </button>
      </div>
      {isActionsOpen ? (
        <PlaytestActionsSheet
          onClose={() => setIsActionsOpen(false)}
          actions={[
            {
              key: 'draw',
              icon: LuLayers,
              label: t('playtest.drawCard'),
              run: handleDrawCard,
              disabled: library.length === 0
            },
            { key: 'shuffle', icon: LuDices, label: t('playtest.shuffle'), run: handleShuffleLibrary },
            {
              key: 'untap',
              icon: LuRefreshCw,
              label: t('playtest.untapAll'),
              run: handleUntapAll,
              disabled: battlefield.length === 0
            },
            { key: 'token', icon: LuPlus, label: t('tokens.summonToken'), run: () => setIsTokenModalOpen(true) },
            { key: 'scry', icon: LuEye, label: t('playtest.scry'), run: () => setScrySurveilPrompt({ type: 'scry' }) },
            {
              key: 'surveil',
              icon: LuScanEye,
              label: t('playtest.surveil'),
              run: () => setScrySurveilPrompt({ type: 'surveil' })
            },
            {
              key: 'log',
              icon: LuFileText,
              label: t('playtest.playtestLog'),
              run: () => setIsLogOpen((open: boolean) => !open)
            },
            {
              key: 'mulligan',
              icon: LuUndo2,
              label: t('playtest.mulligan'),
              run: requestMulligan,
              disabled: isMulliganPhase
            },
            { key: 'restart', icon: LuUndo2, label: t('playtest.resetSimulator'), run: requestRestart }
          ]}
        />
      ) : null}
      {dialogState.isOpen ? (
        <CustomDialog
          isOpen={dialogState.isOpen}
          type={dialogState.type}
          title={dialogState.title}
          message={dialogState.message}
          onConfirm={dialogState.onConfirm}
          onCancel={closeDialog}
          variant={dialogState.variant}
          confirmLabel={dialogState.confirmLabel}
          overPlaytest
        />
      ) : null}
    </div>
  );
}

import { useTranslation } from 'react-i18next';
import { LuArrowRight, LuDices, LuLayers, LuPlus, LuRefreshCw, LuUndo2 } from 'react-icons/lu';
import { usePlaytestContext } from './PlaytestContext';
import { useRipple } from '../../hooks/useRipple';
import { Card } from '../../types/Card';
import useDialog from '../../hooks/useDialog';
import CustomDialog from '../ui/CustomDialog';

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
    turn
  } = usePlaytestContext();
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
            className="hidden sm:inline-flex items-center justify-center min-w-5 h-5 px-1 rounded border border-on-primary/40 bg-on-primary/15 text-xs font-medium leading-none text-on-primary"
          >
            T
          </kbd>
        </button>

        {/* One group: the moves of a turn. Joined from sm up; on a phone they wrap as buttons. */}
        <div className="flex flex-wrap sm:flex-nowrap gap-2 sm:gap-0">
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
              className="hidden sm:inline-flex items-center justify-center min-w-5 h-5 px-1 rounded border border-line-strong bg-surface-2 text-xs font-medium leading-none text-fg-muted"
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
              className="hidden sm:inline-flex items-center justify-center min-w-5 h-5 px-1 rounded border border-line-strong bg-surface-2 text-xs font-medium leading-none text-fg-muted"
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

      <div className="flex items-center gap-1">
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

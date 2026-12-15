import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuTriangleAlert } from 'react-icons/lu';

import { Card } from '../../types/Card';
import { DeckRelatedToken } from '../../types/Deck';
import { PlaytestProvider, usePlaytestContext } from '../playtest/PlaytestContext';
import { PlaytestControlBarTop } from '../playtest/PlaytestControlBarTop';
import { PlaytestControlBarBottom } from '../playtest/PlaytestControlBarBottom';
import { PlaytestLibraryGraveyard } from '../playtest/PlaytestLibraryGraveyard';
import { PlaytestBattlefield } from '../playtest/PlaytestBattlefield';
import { PlaytestHand } from '../playtest/PlaytestHand';
import { PlaytestLog } from '../playtest/PlaytestLog';
import { PlaytestModals } from '../playtest/PlaytestModals';
import { PlaytestFaceChoiceModal } from '../playtest/PlaytestFaceChoiceModal';
import { PlaytestShortcutsOverlay } from '../playtest/PlaytestShortcutsOverlay';
import { PlaytestParticles } from './PlaytestParticles';
import LowLifeWash from '../ui/LowLifeWash';
import { useRipple } from '../../hooks/useRipple';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useShortcutHandler } from '../../hooks/useShortcutHandler';
import useDialog from '../../hooks/useDialog';
import CustomDialog from '../ui/CustomDialog';

interface PlaytestSimulatorProps {
  isOpen: boolean;
  onClose: () => void;
  deckCards: Card[];
  deckFormat?: string;
  deckRelatedTokens?: DeckRelatedToken[];
}

function PlaytestSimulatorContent({
  onClose,
  deckCards,
  deckRelatedTokens
}: {
  onClose: () => void;
  deckCards: Card[];
  deckRelatedTokens: DeckRelatedToken[];
}) {
  const { t } = useTranslation();
  const createRipple = useRipple();
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  const {
    isMulliganPhase,
    mulligans,
    selectedToBottom,
    handleConfirmMulligan,
    handleKeepHand,
    handleDrawCard,
    handleShuffleLibrary,
    handleNextTurn,
    handleUndo,
    handleRedo,
    setIsShortcutsOpen,
    lifeTotal,
    turn,
    battlefield,
    graveyard,
    exile
  } = usePlaytestContext();
  const { dialogState, showConfirm, closeDialog } = useDialog();

  // Closing discards the game; once there is something to lose, ask first.
  const hasProgress = turn > 1 || battlefield.length > 0 || graveyard.length > 0 || exile.length > 0;
  const requestClose = () => {
    if (!hasProgress) {
      onClose();
      return;
    }
    showConfirm(
      t('playtest.discardGameTitle'),
      t('playtest.discardGameMessage'),
      onClose,
      'warning',
      t('playtest.discardGameAction')
    );
  };

  const remainingToSelect = mulligans - selectedToBottom.size;

  // `blocksLowerLayers` is what used to be a `data-playtest-open` flag read by RootLayout:
  // this is a fullscreen mode, so app shortcuts must not fire on the UI hidden behind it —
  // including the keys the simulator itself ignores. Dialogs opened from here register on
  // the modal layer above and still get their key first.
  useShortcutHandler(
    (e) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return false;
      }

      // Last in line: a menu, prompt or panel open inside the simulator takes Escape first on
      // the layer above, so only a bare board closes, the same as the close button.
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
        return true;
      }

      const ctrl = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (ctrl && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return true;
      }
      if (ctrl && key === 'y') {
        e.preventDefault();
        handleRedo();
        return true;
      }
      if (ctrl) return false; // don't fire single-key shortcuts alongside modifiers

      if (e.key === '?') {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
        return true;
      }
      if (key === 'd') {
        e.preventDefault();
        handleDrawCard();
        return true;
      }
      if (key === 's') {
        e.preventDefault();
        handleShuffleLibrary();
        return true;
      }
      if (key === 't') {
        e.preventDefault();
        handleNextTurn();
        return true;
      }
      return false;
    },
    { layer: 'playtest', blocksLowerLayers: true }
  );

  return (
    <div className="modal-overlay p-0 sm:p-4 !z-[var(--z-playtest)]" style={{ zIndex: 'var(--z-playtest)' }}>
      {/* The simulator hosts its own dialogs (scry/surveil, tokens, shortcuts…), each with
          its own trap. Nesting works because the inner container's keydown handler runs
          first and stops the Tab there; this outer trap only catches focus that would
          otherwise fall through to the page behind. */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('playtest.playtestSimulator')}
        className="bg-surface-2 sm:border border-line text-fg sm:rounded-2xl w-full h-full max-w-none shadow-2xl flex flex-col overflow-hidden transition duration-300"
      >
        <PlaytestControlBarTop onClose={requestClose} />

        {isMulliganPhase ? (
          <div className="bg-warning-soft border-b border-warning/40 px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <span className="text-xs text-warning font-semibold flex items-center gap-1.5 justify-center sm:justify-start">
              <LuTriangleAlert className="text-warning shrink-0" />
              <span>
                {t('playtest.mulliganPhaseBanner', {
                  mulligans: String(mulligans),
                  count: remainingToSelect
                })}
              </span>
            </span>
            <div className="flex items-center gap-2 justify-center">
              {mulligans > 0 && remainingToSelect === 0 ? (
                <button
                  type="button"
                  onClick={(event) => {
                    createRipple(event);
                    handleConfirmMulligan();
                  }}
                  className="ripple-container bg-warning hover:bg-warning-hover text-on-warning text-xs font-medium px-4 py-1.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <LuCheck />
                  {t('playtest.confirmMulligan')}
                </button>
              ) : null}
              <button
                type="button"
                onClick={(event) => {
                  createRipple(event);
                  handleKeepHand();
                }}
                className="ripple-container bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                {t('playtest.keepHand')}
              </button>
            </div>
          </div>
        ) : null}

        <div className="flex-1 flex flex-row overflow-hidden min-h-0 sm:min-h-[480px]">
          {/* From lg up the table fits the window: the hand and the bottom bar keep their
              height at the bottom and the battlefield takes what is left, scrolling inside
              itself. Below lg the column scrolls as a whole. */}
          <div className="flex-1 min-h-0 p-3 sm:p-4 max-sm:overflow-hidden overflow-y-auto lg:overflow-hidden flex flex-col gap-3 sm:gap-4 relative bg-surface-0">
            <LowLifeWash active={lifeTotal <= 5} />
            <PlaytestParticles />

            {/* On a phone the board scrolls in the space above the hand, which stays in reach. */}
            <div className="relative flex flex-col lg:flex-row gap-3 sm:gap-4 items-stretch z-10 lg:flex-1 lg:min-h-0 max-sm:flex-1 max-sm:min-h-0 max-sm:overflow-y-auto">
              <PlaytestLibraryGraveyard />
              <PlaytestBattlefield />
            </div>

            <PlaytestHand />

            {/* Phones: the turn controls stay at the thumb while the board scrolls above them;
                they used to fall below the fold under the hand. */}
            <div className="max-sm:sticky max-sm:bottom-0 max-sm:z-20 max-sm:-mx-3 max-sm:-mb-3 max-sm:px-3 max-sm:py-2 max-sm:bg-surface-0 max-sm:border-t max-sm:border-line">
              <PlaytestControlBarBottom deckCards={deckCards} />
            </div>
          </div>

          <PlaytestLog />
        </div>
      </div>

      <PlaytestModals deckRelatedTokens={deckRelatedTokens} />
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
      <PlaytestFaceChoiceModal />
      <PlaytestShortcutsOverlay />
    </div>
  );
}

export default function PlaytestSimulator({
  isOpen,
  onClose,
  deckCards,
  deckFormat,
  deckRelatedTokens
}: PlaytestSimulatorProps) {
  if (!isOpen) return null;

  return createPortal(
    <PlaytestProvider deckCards={deckCards} deckFormat={deckFormat} isOpen={isOpen}>
      <PlaytestSimulatorContent onClose={onClose} deckCards={deckCards} deckRelatedTokens={deckRelatedTokens || []} />
    </PlaytestProvider>,
    document.body
  );
}

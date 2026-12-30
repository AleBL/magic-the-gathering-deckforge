import { localizedCardName } from '../../utils/cardFaces';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BanIcon, SkullIcon } from '../icons';
import { usePlaytestContext } from './PlaytestContext';
import { PlaytestBattlefieldContextMenu } from './PlaytestBattlefieldContextMenu';
import PileExplorerModal from './PileExplorerModal';
import ScrySurveilModal from './ScrySurveilModal';
import { PlaytestTokenModal } from './PlaytestTokenModal';
import CardDetailModal from '../card/CardDetailModal';
import { PlaytestCard } from '../../types/Playtest';
import { DeckRelatedToken } from '../../types/Deck';
import { PlaytestZone } from '../../types/enums';
import { PLAYTEST_CARD_DETAIL_Z_INDEX } from '../../constants';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';

const QUICK_AMOUNTS = [1, 2, 3, 4, 5];

export function PlaytestModals({ deckRelatedTokens }: { deckRelatedTokens: DeckRelatedToken[] }) {
  const { t } = useTranslation();
  const {
    contextMenu,
    setContextMenu,
    libraryContextMenu,
    setLibraryContextMenu,
    positionPrompt,
    setPositionPrompt,
    scrySurveilPrompt,
    setScrySurveilPrompt,
    pileExplorerConfig,
    setPileExplorerConfig,
    scrySurveilConfig,
    setScrySurveilConfig,
    isTokenModalOpen,
    setIsTokenModalOpen,
    selectedDetailCard,
    setSelectedDetailCard,
    handleSendToLibraryPosition,
    handleDiscardFromHand,
    handleSendToExile,
    handleSummonToken,
    moveCard,
    library,
    hand,
    graveyard,
    exile,
    setLibrary,
    setGraveyard,
    logAction,
    getCardImageUrl
  } = usePlaytestContext();

  const scrySurveilDialogRef = useFocusTrap<HTMLDivElement>(!!scrySurveilPrompt);
  useEscapeKey(() => setScrySurveilPrompt(null), !!scrySurveilPrompt);

  const positionDialogRef = useFocusTrap<HTMLDivElement>(!!positionPrompt);
  useEscapeKey(() => setPositionPrompt(null), !!positionPrompt);

  const contextMenuRef = useFocusTrap<HTMLDivElement>(!!contextMenu);
  useEscapeKey(() => setContextMenu(null), !!contextMenu);

  const libraryContextMenuRef = useFocusTrap<HTMLDivElement>(!!libraryContextMenu);
  useEscapeKey(() => setLibraryContextMenu(null), !!libraryContextMenu);

  // A press anywhere off an open menu closes it, as Escape does. Nothing did: "+1 counter" and
  // the rest stayed over the table until one of them was chosen. A right-click on another card
  // closes this menu on the press and opens that card's on the contextmenu event after it.
  const isMenuOpen = Boolean(contextMenu || libraryContextMenu);
  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (contextMenuRef.current?.contains(target) || libraryContextMenuRef.current?.contains(target)) return;
      setContextMenu(null);
      setLibraryContextMenu(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isMenuOpen, contextMenuRef, libraryContextMenuRef, setContextMenu, setLibraryContextMenu]);

  return (
    <>
      {/* Context Menu Overlay */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          className="fixed z-[var(--z-playtest-menu)] bg-surface-1 border border-line-strong shadow-2xl rounded-xl py-1 w-48 animate-fadeIn"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          {contextMenu.zone === 'battlefield' && <PlaytestBattlefieldContextMenu playtestId={contextMenu.playtestId} />}

          {contextMenu.zone === 'hand' && (
            <>
              {/* First, as on a touch screen this menu is the hand card's one control (its
                  details button is mouse-only there: two per card crowded a closed fan). */}
              <button
                type="button"
                className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
                onClick={() => {
                  const card = hand.find((entry) => entry.playtestId === contextMenu.playtestId)?.card;
                  if (card) setSelectedDetailCard(card);
                  setContextMenu(null);
                }}
              >
                {t('cardDetails.viewCardDetails')}
              </button>
              <div className="h-px bg-surface-2 my-1"></div>
              <button
                type="button"
                className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
                onClick={() => {
                  handleSendToLibraryPosition(contextMenu.playtestId, 0);
                  setContextMenu(null);
                }}
              >
                {t('playtest.toLibraryTop')}
              </button>
              <button
                type="button"
                className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
                onClick={() => {
                  handleSendToLibraryPosition(contextMenu.playtestId, library.length);
                  setContextMenu(null);
                }}
              >
                {t('playtest.toLibraryBottom')}
              </button>
              <button
                type="button"
                className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors cursor-pointer"
                onClick={() => {
                  setPositionPrompt({ playtestId: contextMenu.playtestId });
                  setContextMenu(null);
                }}
              >
                {t('playtest.toLibraryPosition')}
              </button>
              <div className="h-px bg-surface-2 my-1"></div>
              <button
                type="button"
                className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-danger font-medium transition-colors flex items-center gap-2 cursor-pointer"
                onClick={() => {
                  handleDiscardFromHand(contextMenu.playtestId);
                  setContextMenu(null);
                }}
              >
                <SkullIcon className="text-xs" />
                {t('playtest.discardCard')}
              </button>
              <button
                type="button"
                className="w-full text-left px-4 py-2 hover:bg-surface-2 text-sm text-fg font-medium transition-colors flex items-center gap-2 cursor-pointer"
                onClick={() => {
                  handleSendToExile(contextMenu.playtestId, PlaytestZone.HAND);
                  setContextMenu(null);
                }}
              >
                <BanIcon className="text-xs" />
                {t('playtest.moveToExile')}
              </button>
            </>
          )}
        </div>
      )}

      {/* Library Context Menu */}
      {libraryContextMenu && (
        <div
          ref={libraryContextMenuRef}
          className="fixed z-[var(--z-playtest-menu)] bg-surface-2 border border-line-strong shadow-2xl rounded-xl py-1 w-48 animate-fadeIn"
          style={{ top: libraryContextMenu.y, left: libraryContextMenu.x }}
        >
          <button
            className="w-full text-left px-4 py-2 hover:bg-surface-3 text-sm text-fg transition-colors cursor-pointer"
            onClick={() => {
              setPileExplorerConfig({ title: t('playtest.library'), pile: 'library' });
              setLibraryContextMenu(null);
            }}
          >
            {t('playtest.viewLibrary')}
          </button>
          <button
            className="w-full text-left px-4 py-2 hover:bg-surface-3 text-sm text-fg transition-colors cursor-pointer"
            onClick={() => {
              setScrySurveilPrompt({ type: 'scry' });
              setLibraryContextMenu(null);
            }}
          >
            {t('playtest.scry')}...
          </button>
          <button
            className="w-full text-left px-4 py-2 hover:bg-surface-3 text-sm text-fg transition-colors cursor-pointer"
            onClick={() => {
              setScrySurveilPrompt({ type: 'surveil' });
              setLibraryContextMenu(null);
            }}
          >
            {t('playtest.surveil')}...
          </button>
        </div>
      )}

      {/* Scry/Surveil Prompt */}
      {scrySurveilPrompt && (
        <div className="fixed inset-0 z-[var(--z-playtest-dialog)] flex items-center justify-center bg-gray-950/60 p-4 animate-fadeIn">
          <div
            ref={scrySurveilDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="scry-surveil-prompt-title"
            className="bg-surface-1 border border-line-strong rounded-xl shadow-2xl p-6 flex flex-col gap-4"
          >
            <h3 id="scry-surveil-prompt-title" className="modal-title">
              {t('playtest.promptAmount', { action: t(`playtest.${scrySurveilPrompt.type}`) })}
            </h3>
            {/* Nearly every scry is for one to five: one press each, the field for the rest. */}
            <div className="flex gap-2">
              {QUICK_AMOUNTS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  className="scry-amount"
                  onClick={() => {
                    setScrySurveilConfig({ type: scrySurveilPrompt.type, amount });
                    setScrySurveilPrompt(null);
                  }}
                >
                  {amount}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const amount = parseInt(formData.get('amount') as string, 10);
                if (!isNaN(amount) && amount > 0) {
                  setScrySurveilConfig({ type: scrySurveilPrompt.type, amount });
                }
                setScrySurveilPrompt(null);
              }}
              className="flex flex-col gap-4 border-t border-line pt-4"
            >
              <label htmlFor="scry-amount-field" className="-mb-2 text-sm text-fg-secondary">
                {t('playtest.otherAmount')}
              </label>
              <input
                id="scry-amount-field"
                name="amount"
                type="number"
                min="1"
                max={library.length}
                defaultValue="6"
                className="w-full bg-surface-0 border border-line-strong rounded-lg px-4 py-2 text-fg focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-focus"
              />
              <div className="flex gap-3 justify-end mt-2">
                <button type="button" onClick={() => setScrySurveilPrompt(null)} className="secondary-button">
                  {t('common.cancel')}
                </button>
                <button type="submit" className="primary-button">
                  {t('common.confirm')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Position Prompt */}
      {positionPrompt && (
        <div className="fixed inset-0 z-[var(--z-playtest-dialog)] flex items-center justify-center bg-gray-950/60 p-4 animate-fadeIn">
          <div
            ref={positionDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="position-prompt-title"
            className="bg-surface-1 border border-line-strong rounded-xl shadow-2xl p-6 flex flex-col gap-4"
          >
            <h3 id="position-prompt-title" className="modal-title">
              {t('playtest.toLibraryPosition')}
            </h3>
            <p className="text-sm text-fg-secondary">{t('export.positionPrompt')}</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const pos = parseInt(formData.get('position') as string, 10);
                if (!isNaN(pos)) {
                  handleSendToLibraryPosition(positionPrompt.playtestId, Math.max(0, pos - 1));
                }
                setPositionPrompt(null);
              }}
              className="flex flex-col gap-4"
            >
              <input
                name="position"
                type="number"
                min="1"
                defaultValue="1"
                className="w-full bg-surface-0 border border-line-strong rounded-lg px-4 py-2 text-fg focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-focus"
              />
              <div className="flex gap-3 justify-end mt-2">
                <button type="button" onClick={() => setPositionPrompt(null)} className="secondary-button">
                  {t('common.cancel')}
                </button>
                <button type="submit" className="primary-button">
                  {t('common.confirm')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pile Explorer Modal */}
      {pileExplorerConfig && (
        <PileExplorerModal
          title={pileExplorerConfig.title}
          cards={
            pileExplorerConfig.pile === 'library' ? library : pileExplorerConfig.pile === 'exile' ? exile : graveyard
          }
          onClose={() => setPileExplorerConfig(null)}
          onMoveCard={(playtestId, destination, placement) => {
            const moved = moveCard(playtestId, pileExplorerConfig.pile, destination, placement);
            if (moved) {
              logAction(
                t('playtest.movedFromPileLog', {
                  name: localizedCardName(moved.card),
                  source: t(`playtest.${pileExplorerConfig.pile}`),
                  dest: t(`playtest.${destination}`)
                })
              );
            }
          }}
        />
      )}

      {/* Scry/Surveil Modal */}
      {scrySurveilConfig && (
        <ScrySurveilModal
          type={scrySurveilConfig.type}
          amount={scrySurveilConfig.amount}
          initialCards={library.slice(0, scrySurveilConfig.amount)}
          onClose={() => setScrySurveilConfig(null)}
          onComplete={(topCards, otherCards) => {
            const remainingLibrary = library.slice(scrySurveilConfig.amount);
            setLibrary([...topCards, ...remainingLibrary]);

            if (scrySurveilConfig.type === 'scry') {
              setLibrary((prev: PlaytestCard[]) => [...prev, ...otherCards]);
              logAction(
                t('playtest.scryLog')
                  .replace('{{amount}}', String(scrySurveilConfig.amount))
                  .replace('{{top}}', String(topCards.length))
                  .replace('{{bottom}}', String(otherCards.length))
              );
            } else {
              setGraveyard((prev: PlaytestCard[]) => [...otherCards, ...prev]);
              logAction(
                t('playtest.surveilLog')
                  .replace('{{amount}}', String(scrySurveilConfig.amount))
                  .replace('{{top}}', String(topCards.length))
                  .replace('{{grave}}', String(otherCards.length))
              );
            }

            setScrySurveilConfig(null);
          }}
        />
      )}

      {/* Token Modal */}
      <PlaytestTokenModal
        isOpen={isTokenModalOpen}
        onClose={() => setIsTokenModalOpen(false)}
        onSelectToken={handleSummonToken}
        deckRelatedTokens={deckRelatedTokens}
      />

      {/* Card Details Modal */}
      {selectedDetailCard && (
        <CardDetailModal
          card={selectedDetailCard}
          imageUrl={getCardImageUrl(selectedDetailCard)}
          onClose={() => setSelectedDetailCard(null)}
          hidePrintsSidebar={true}
          hidePriceAndLegality={true}
          zIndex={PLAYTEST_CARD_DETAIL_Z_INDEX}
        />
      )}
    </>
  );
}

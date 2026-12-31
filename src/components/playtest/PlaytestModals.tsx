import { useTranslation } from 'react-i18next';
import { usePlaytestContext } from './PlaytestContext';
import { PlaytestCardMenu } from './PlaytestCardMenu';
import { PlaytestContextMenu } from './PlaytestContextMenu';
import { PlaytestNumberPrompt } from './PlaytestNumberPrompt';
import PileExplorerModal from './PileExplorerModal';
import ScrySurveilModal from './ScrySurveilModal';
import { PlaytestTokenModal } from './PlaytestTokenModal';
import CardDetailModal from '../card/CardDetailModal';
import { PlaytestCard } from '../../types/Playtest';
import { DeckRelatedToken } from '../../types/Deck';
import { PLAYTEST_CARD_DETAIL_Z_INDEX } from '../../constants';
import { getCardImageUrl } from '../../utils/cardImage';
import { playtestCardName } from '../../utils/playtestBoard';

const QUICK_AMOUNTS = [1, 2, 3, 4, 5];

export function PlaytestModals({ deckRelatedTokens }: { deckRelatedTokens: DeckRelatedToken[] }) {
  const { t } = useTranslation();
  const table = usePlaytestContext();
  const { library, setLibrary, setGraveyard, logAction } = table;
  const { libraryContextMenu, setLibraryContextMenu, positionPrompt, setPositionPrompt, openPile, setOpenPile } = table;
  const { scrySurveilPrompt, setScrySurveilPrompt, scrySurveilConfig, setScrySurveilConfig } = table;
  const { selectedDetailCard, setSelectedDetailCard } = table;

  const finishScrySurveil = (topCards: PlaytestCard[], otherCards: PlaytestCard[]) => {
    if (!scrySurveilConfig) return;
    const { type, amount } = scrySurveilConfig;
    const rest = library.slice(amount);
    const count = otherCards.length;
    if (type === 'scry') {
      setLibrary([...topCards, ...rest, ...otherCards]);
      logAction(t('playtest.scryLog', { amount, top: topCards.length, bottom: count }));
    } else {
      setLibrary([...topCards, ...rest]);
      setGraveyard((graveyard) => [...otherCards, ...graveyard]);
      logAction(t('playtest.surveilLog', { amount, top: topCards.length, grave: count }));
    }
    setScrySurveilConfig(null);
  };

  return (
    <>
      <PlaytestCardMenu />

      {libraryContextMenu && (
        <PlaytestContextMenu
          raised
          at={libraryContextMenu}
          onClose={() => setLibraryContextMenu(null)}
          items={[
            { label: t('playtest.viewLibrary'), run: () => setOpenPile('library') },
            { label: `${t('playtest.scry')}...`, run: () => setScrySurveilPrompt('scry') },
            { label: `${t('playtest.surveil')}...`, run: () => setScrySurveilPrompt('surveil') }
          ]}
        />
      )}

      {scrySurveilPrompt && (
        <PlaytestNumberPrompt
          title={t('playtest.promptAmount', { action: t(`playtest.${scrySurveilPrompt}`) })}
          label={t('playtest.otherAmount')}
          defaultValue={6}
          max={library.length}
          onConfirm={(amount) => setScrySurveilConfig({ type: scrySurveilPrompt, amount })}
          onClose={() => setScrySurveilPrompt(null)}
        >
          {/* Nearly every scry is for one to five: one press each, the field for the rest. */}
          <div className="flex gap-2">
            {QUICK_AMOUNTS.map((amount) => (
              <button
                key={amount}
                type="button"
                className="scry-amount"
                onClick={() => {
                  setScrySurveilConfig({ type: scrySurveilPrompt, amount });
                  setScrySurveilPrompt(null);
                }}
              >
                {amount}
              </button>
            ))}
          </div>
        </PlaytestNumberPrompt>
      )}

      {positionPrompt && (
        <PlaytestNumberPrompt
          title={t('playtest.toLibraryPosition')}
          defaultValue={1}
          onConfirm={(position) => table.handleSendToLibraryPosition(positionPrompt, position - 1)}
          onClose={() => setPositionPrompt(null)}
        >
          <p className="text-sm text-fg-secondary">{t('export.positionPrompt')}</p>
        </PlaytestNumberPrompt>
      )}

      {openPile && (
        <PileExplorerModal
          title={t(`playtest.${openPile}`)}
          cards={table[openPile]}
          onClose={() => setOpenPile(null)}
          onMoveCard={(playtestId, destination, placement) => {
            const moved = table.moveCard(playtestId, openPile, destination, placement);
            if (!moved) return;
            logAction(
              t('playtest.movedFromPileLog', {
                name: playtestCardName(moved),
                source: t(`playtest.${openPile}`),
                dest: t(`playtest.${destination}`)
              })
            );
          }}
        />
      )}

      {scrySurveilConfig && (
        <ScrySurveilModal
          type={scrySurveilConfig.type}
          amount={scrySurveilConfig.amount}
          initialCards={library.slice(0, scrySurveilConfig.amount)}
          onClose={() => setScrySurveilConfig(null)}
          onComplete={finishScrySurveil}
        />
      )}

      <PlaytestTokenModal
        isOpen={table.isTokenModalOpen}
        onClose={() => table.setIsTokenModalOpen(false)}
        onSelectToken={table.handleSummonToken}
        deckRelatedTokens={deckRelatedTokens}
      />

      {selectedDetailCard && (
        <CardDetailModal
          card={selectedDetailCard}
          imageUrl={getCardImageUrl(selectedDetailCard)}
          onClose={() => setSelectedDetailCard(null)}
          hidePrintsSidebar
          hidePriceAndLegality
          zIndex={PLAYTEST_CARD_DETAIL_Z_INDEX}
        />
      )}
    </>
  );
}

import { lazy, Suspense } from 'react';
import { Card } from '../../types/Card';
import { DeckFormat, DeckRelatedToken } from '../../types/Deck';
import { cardArtCrop, largeCardArt, resolveDeckCoverCard } from '../../utils/deckCover';

const PlaytestSimulator = lazy(() => import('../playtest/PlaytestSimulator'));
const DeckProxyPrint = lazy(() => import('./DeckProxyPrint'));

interface DeckPreviewOverlaysProps {
  cards: Card[];
  coverCardId?: string;
  isPlaytestOpen: boolean;
  onClosePlaytest: () => void;
  isProxyPrintOpen: boolean;
  onCloseProxyPrint: () => void;
  deckFormat?: DeckFormat;
  deckName?: string;
  deckRelatedTokens?: DeckRelatedToken[];
}

/** Lazy-loaded playtest and proxy-print overlays shared by both DeckPreview branches. */
function DeckPreviewOverlays({
  cards,
  coverCardId,
  isPlaytestOpen,
  onClosePlaytest,
  isProxyPrintOpen,
  onCloseProxyPrint,
  deckFormat,
  deckName,
  deckRelatedTokens
}: DeckPreviewOverlaysProps) {
  const cover = resolveDeckCoverCard({ cards, coverCardId });
  const ownArt = cardArtCrop(cover);
  // The sharp scan over the card's own, which stays when the other does not load.
  const matArt = ownArt && [...new Set([largeCardArt(cover), ownArt])].map((art) => `url(${art})`).join(', ');

  return (
    <>
      <Suspense fallback={null}>
        <PlaytestSimulator
          isOpen={isPlaytestOpen}
          onClose={onClosePlaytest}
          deckCards={cards}
          deckFormat={deckFormat}
          matArt={matArt}
          deckRelatedTokens={deckRelatedTokens}
        />
      </Suspense>

      <Suspense fallback={null}>
        <DeckProxyPrint
          isOpen={isProxyPrintOpen}
          onClose={onCloseProxyPrint}
          cards={cards}
          deckName={deckName}
          deckRelatedTokens={deckRelatedTokens}
        />
      </Suspense>
    </>
  );
}

export default DeckPreviewOverlays;

import { useState } from 'react';
import { Card } from '../../types/Card';
import { Deck } from '../../types/Deck';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { localizedCardName } from '../../utils/cardFaces';
import {
  artView,
  cardArtCrop,
  coverCrop,
  coverStyle,
  deckCloth,
  headerCards,
  resolveDeckCoverCard
} from '../../utils/deckCover';
import { getCardImageUrl } from '../../utils/deckGrouping';
import CardDetailModal from '../card/CardDetailModal';
import { CoverAir } from './CoverAir';

/** Little of the art is cut on a wide page, so it is cut from the bottom: a head at the very top stays. */
const WIDE_FOCUS = 10;

/**
 * The open deck's picture. A wide page gives the room between the name and its edge to the
 * commander, or to both, each opening its card; a deck without one keeps its cover there, larger.
 */
export function DeckHeaderArt({ deck }: { readonly deck: Deck }) {
  const isWide = useMediaQuery('(min-width: 1800px)');
  const [open, setOpen] = useState<Card | null>(null);
  const cover = resolveDeckCoverCard(deck);
  const air = <CoverAir cloth={deckCloth(deck.cards)} />;

  if (!isWide) {
    return (
      <div className="deck-header-art" aria-hidden="true">
        <img src={cardArtCrop(cover)} alt="" style={coverStyle(deck)} />
        {air}
      </div>
    );
  }

  const cards = headerCards(deck);
  const framed = (card: Card) => ({
    ...coverCrop(card === cover ? (deck.coverFocus ?? WIDE_FOCUS) : WIDE_FOCUS),
    ...artView(card)
  });
  return (
    <>
      <div className="deck-header-art deck-header-panels">
        {cards.map((card) => (
          <button key={card.id} type="button" onClick={() => setOpen(card)} aria-label={localizedCardName(card)}>
            <img src={cardArtCrop(card)} alt="" style={framed(card)} />
            <span aria-hidden="true">{localizedCardName(card)}</span>
          </button>
        ))}
        {air}
      </div>
      {open ? (
        <CardDetailModal
          card={open}
          imageUrl={getCardImageUrl(open)}
          onClose={() => setOpen(null)}
          siblings={cards}
          onStep={setOpen}
          isDeckCard
          deckCards={deck.cards}
        />
      ) : null}
    </>
  );
}

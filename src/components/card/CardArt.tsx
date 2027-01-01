import type { ComponentProps } from 'react';
import { Card } from '../../types/Card';
import { cardArtCrop, largeCardArt } from '../../utils/deckCover';

interface CardArtProps extends Omit<ComponentProps<'img'>, 'src' | 'alt' | 'onError'> {
  readonly card?: Card;
}

/** A card's art where it is shown large: its sharpest scan, or its own when that one does not load. */
export function CardArt({ card, ...image }: CardArtProps) {
  return (
    <img
      {...image}
      src={largeCardArt(card)}
      alt=""
      onError={({ currentTarget }) => {
        const own = cardArtCrop(card);
        if (own && currentTarget.getAttribute('src') !== own) currentTarget.src = own;
      }}
    />
  );
}

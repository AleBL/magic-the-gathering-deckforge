import type { CSSProperties } from 'react';
import { Card } from '../types/Card';
import { Deck } from '../types/Deck';
import { englishPrintingImage } from './cardImage';
import { deckColorIdentity } from './deckSuggestions';
import { MAX_COMMANDERS } from './deckValidator';

export function cardArtCrop(card?: Card): string | undefined {
  return card?.image_uris?.art_crop ?? card?.card_faces?.[0]?.image_uris?.art_crop;
}

/**
 * The same art for where it is shown large. A localized printing is mostly a low resolution scan,
 * and the English one under its number carries the same picture, sharp.
 */
export function largeCardArt(card?: Card): string | undefined {
  const own = cardArtCrop(card);
  if (!card || !own || card.image_status === 'highres_scan') return own;
  return englishPrintingImage(card, 'art_crop') || own;
}

/** The deck's commander, else the card most likely to carry good key art. */
export function pickHeroCard(cards: Card[]): Card | undefined {
  return cards.find((card) => card.isCommander) ?? cards.find((card) => card.image_uris?.art_crop);
}

/** The chosen cover only wins while the card is still in the deck; removing it re-picks. */
export function resolveDeckCoverCard(deck: Pick<Deck, 'cards' | 'coverCardId'>): Card | undefined {
  if (deck.coverCardId) {
    const chosen = deck.cards.find((card) => card.id === deck.coverCardId);
    if (chosen) return chosen;
  }
  return pickHeroCard(deck.cards);
}

export function resolveDeckCoverArt(deck: Pick<Deck, 'cards' | 'coverCardId'>): string | undefined {
  return cardArtCrop(resolveDeckCoverCard(deck));
}

/** The pictures of a wide deck header: the commander or both, else the cover. */
export function headerCards(deck: Pick<Deck, 'cards' | 'coverCardId'>): Card[] {
  const commanders = deck.cards.filter((card) => card.isCommander && cardArtCrop(card)).slice(0, MAX_COMMANDERS);
  const cover = resolveDeckCoverCard(deck);
  return commanders.length || !cover ? commanders : [cover];
}

/** Where every cover is cropped until its deck says otherwise: high enough to keep a face. */
export const DEFAULT_COVER_FOCUS = 26;

export const coverCrop = (focus = DEFAULT_COVER_FOCUS) => ({ objectPosition: `50% ${focus}%` });

/** Scryfall draws both halves of a split card in one picture: a cover or a row shows the first. */
export const artView = (card?: Card): CSSProperties =>
  card?.layout === 'split' ? ({ objectViewBox: 'inset(0 51% 0 0)' } as CSSProperties) : {};

/** How a deck's cover is framed: its chosen height and, for a split card, one half. */
export const coverStyle = (deck: Pick<Deck, 'cards' | 'coverCardId' | 'coverFocus'>): CSSProperties => ({
  ...coverCrop(deck.coverFocus),
  ...artView(resolveDeckCoverCard(deck))
});

/** The cloth a deck's book is bound in: its one color, M for several, C for none. */
export function deckCloth(cards: Card[]): string {
  const colors = deckColorIdentity(cards);
  return colors.length > 1 ? 'M' : (colors[0] ?? 'C');
}

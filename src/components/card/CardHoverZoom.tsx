import { MutableRefObject, useEffect, useState } from 'react';
import DeckFloatingPreview from '../deck/DeckFloatingPreview';
import type { CardHoverHandler } from './CardGrid';

/** How long the pointer rests on a card before it opens large: passing over the grid opens none. */
const REST_MS = 350;

type Hover = Parameters<CardHoverHandler>[0];

interface CardHoverZoomProps {
  /**
   * Filled with this preview's handler. A ref, not state in the search: the pointer moves
   * constantly, and only this small component should render for it.
   */
  readonly handlerRef: MutableRefObject<CardHoverHandler | null>;
}

/**
 * The card a mouse rests on, large and readable beside the pointer, as the deck list already
 * shows it: small results (the S size, the editor's narrow search pane) are hard to read.
 */
export function CardHoverZoom({ handlerRef }: CardHoverZoomProps) {
  const [hover, setHover] = useState<Hover>(null);
  const [restedId, setRestedId] = useState<string | null>(null);
  const cardId = hover?.card.id ?? null;

  useEffect(() => {
    handlerRef.current = setHover;
    return () => {
      handlerRef.current = null;
    };
  }, [handlerRef]);

  useEffect(() => {
    if (!cardId) return undefined;
    const timer = setTimeout(() => setRestedId(cardId), REST_MS);
    return () => clearTimeout(timer);
  }, [cardId]);

  if (!hover || restedId !== hover.card.id) return null;
  return <DeckFloatingPreview card={hover.card} mousePos={{ x: hover.x, y: hover.y }} over={hover.over} />;
}

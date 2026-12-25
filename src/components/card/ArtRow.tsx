import { ReactNode } from 'react';
import { Card } from '../../types/Card';
import { artView, cardArtCrop } from '../../utils/deckCover';
import { localizedCardName } from '../../utils/cardFaces';

interface ArtRowProps {
  readonly card?: Card;
  /** The stored English name, for a card that is no longer at hand. */
  readonly name?: string;
  readonly lead?: ReactNode;
  readonly end?: ReactNode;
  readonly note?: ReactNode;
}

/** A card on one line of a `.value-rows` list: its name on the paper and its art to the right. */
export function ArtRow({ card, name, lead, end, note }: ArtRowProps) {
  const art = cardArtCrop(card);
  const label = card ? localizedCardName(card) : name;
  return (
    <li className="deck-row art-row">
      {art ? (
        <span className="deck-row-art" aria-hidden="true">
          <img src={art} alt="" loading="lazy" style={artView(card)} />
        </span>
      ) : null}
      {lead ? <span className="art-row-lead">{lead}</span> : null}
      <span className="value-row-name">
        {label}
        {note ? <span className="art-row-note">{note}</span> : null}
      </span>
      {end ? <span className="deck-row-cost">{end}</span> : null}
    </li>
  );
}

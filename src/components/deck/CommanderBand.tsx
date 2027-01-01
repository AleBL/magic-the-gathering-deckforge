import { type MouseEvent } from 'react';
import { Card } from '../../types/Card';
import { DeckFormat } from '../../types/Deck';
import { localizedCardName } from '../../utils/cardFaces';
import { cardArtCrop } from '../../utils/deckCover';
import { cardFormatStatus } from '../../utils/deckValidator';
import { parseTextWithSymbols } from '../../utils/symbolHelper';
import { CardArt } from '../card/CardArt';
import { CardStatusChip } from './CardStatusChip';

interface CommanderBandProps {
  readonly card: Card;
  readonly activeFormat?: DeckFormat;
  readonly onSelect: (card: Card) => void;
  readonly onHoverEnter: (card: Card, e: MouseEvent) => void;
  readonly onHoverMove: (e: MouseEvent) => void;
  readonly onHoverLeave: () => void;
}

/** A stored deck's commander: more room than a row, its art over the right half. */
export function CommanderBand({
  card,
  activeFormat,
  onSelect,
  onHoverEnter,
  onHoverMove,
  onHoverLeave
}: CommanderBandProps) {
  const cost = card.mana_cost || card.card_faces?.[0]?.mana_cost;
  return (
    // The name is the button, stretched over the band; the pointer only shows the card's preview.
    <div
      data-deck-card-id={card.id}
      className="commander-band"
      onMouseEnter={(e) => onHoverEnter(card, e)}
      onMouseMove={onHoverMove}
      onMouseLeave={onHoverLeave}
    >
      {cardArtCrop(card) ? (
        <span className="commander-band-art" aria-hidden="true">
          <CardArt card={card} />
        </span>
      ) : null}
      <div className="commander-band-text">
        <button type="button" className="commander-band-name font-display" onClick={() => onSelect(card)}>
          {localizedCardName(card)}
        </button>
        <span className="commander-band-type">{card.printed_type_line || card.type_line}</span>
        <CardStatusChip status={cardFormatStatus(card, activeFormat)} />
      </div>
      {cost ? <span className="deck-row-cost commander-band-cost">{parseTextWithSymbols(cost)}</span> : null}
    </div>
  );
}

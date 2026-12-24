import { useTranslation } from 'react-i18next';
import { LuCrown } from 'react-icons/lu';
import { Card } from '../../types/Card';
import { CardSize } from '../../types';
import { groupCardsByUnique } from '../../utils/deckGrouping';
import { DeckFormat } from '../../types/Deck';
import CardGrid from '../card/CardGrid';
import { CommanderBand } from './CommanderBand';
import { DeckCardListItem } from './DeckCardListItem';

interface DeckCommandersHeaderProps {
  commanders: Card[];
  cardSize: CardSize;
  viewMode: 'list' | 'grid' | 'stack';
  isRemovable: boolean;
  onHoverEnter: (card: Card, e: React.MouseEvent) => void;
  onHoverMove: (e: React.MouseEvent) => void;
  onHoverLeave: () => void;
  onToggleCommander: (card: Card) => void;
  onAddToDeck: (card: Card) => void;
  onRemoveFromDeck: (card: Card) => void;
  onCardSelect: (card: Card) => void;
  onUpdateCard?: (updatedCard: Card) => void;
  /** Opens the card's printings, from the row's menu. */
  onChangeArt: (card: Card) => void;
  activeFormat?: DeckFormat;
}

function DeckCommandersHeader({
  commanders,
  cardSize,
  viewMode,
  isRemovable,
  onHoverEnter,
  onHoverMove,
  onHoverLeave,
  onToggleCommander,
  onAddToDeck,
  onRemoveFromDeck,
  onCardSelect,
  onUpdateCard,
  onChangeArt,
  activeFormat
}: DeckCommandersHeaderProps) {
  const { t } = useTranslation();

  if (commanders.length === 0) return null;

  // A section of the deck like the others: its name in the rubric, a gilt rule and the count.
  // It used to be an amber box with a stripe down its rows, a card inside the deck's card.
  const header = (
    <h4 className="deck-group-heading">
      <span className="section-label flex items-center gap-1.5">
        <LuCrown className="text-gilt shrink-0 text-base" aria-hidden="true" />
        {t('cardDetails.commanders')}
      </span>
      <span className="section-count">{commanders.length}</span>
    </h4>
  );

  if (viewMode === 'grid') {
    return (
      <div className="space-y-3 mb-6">
        {header}
        <CardGrid
          cards={commanders}
          size={cardSize}
          onAddToDeck={isRemovable ? onAddToDeck : undefined}
          onRemoveFromDeck={isRemovable ? onRemoveFromDeck : undefined}
          showRemoveButton={isRemovable}
          isDeckCard={true}
          deckCards={commanders}
          onSelectPrint={onUpdateCard}
          isEditMode={isRemovable}
        />
      </div>
    );
  }

  // While editing the commander is a row like the rest, with the row's buttons.
  if (!isRemovable) {
    return (
      <div className="mb-6">
        {header}
        <div className="commander-bands">
          {groupCardsByUnique(commanders).map(({ card }) => (
            <CommanderBand
              key={card.id}
              card={card}
              activeFormat={activeFormat}
              onSelect={onCardSelect}
              onHoverEnter={onHoverEnter}
              onHoverMove={onHoverMove}
              onHoverLeave={onHoverLeave}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-6">
      {header}
      <div className="deck-list-compact">
        {groupCardsByUnique(commanders).map(({ count, card }) => (
          <DeckCardListItem
            key={card.id}
            card={card}
            count={count}
            activeFormat={activeFormat}
            isRemovable={isRemovable}
            isTokenZone={false}
            onToggleCommander={onToggleCommander}
            onUpdateCard={onChangeArt}
            onAddToDeck={onAddToDeck}
            onRemoveFromDeck={onRemoveFromDeck}
            onSelectCard={onCardSelect}
            onHoverEnter={onHoverEnter}
            onHoverMove={onHoverMove}
            onHoverLeave={onHoverLeave}
          />
        ))}
      </div>
    </div>
  );
}

export default DeckCommandersHeader;

import { CSSProperties, useMemo, useState, memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { CardSize } from '../../types';
import { DeckZone } from '../../types/enums';
import { DeckFormat } from '../../types/Deck';
import { DeckCardGrouped, GroupedCards, groupCardsByUnique, translateGroupTitle } from '../../utils/deckGrouping';
import { chunksOf } from '../../utils/chunksOf';
import { getCardImageUrl } from '../../utils/cardImage';
import CardDetailModal from '../card/CardDetailModal';
import { DeckStackPlaymatCard } from './DeckStackPlaymatCard';
import { DeckGroupHeading } from './DeckGroupHeading';

interface DeckStackViewProps {
  groups: GroupedCards[];
  cardSize: CardSize;
  isRemovable: boolean;
  onHoverEnter: (card: Card, e: React.MouseEvent) => void;
  onHoverMove: (e: React.MouseEvent) => void;
  onHoverLeave: () => void;
  onRemoveFromDeck: (card: Card) => void;
  onAddToDeck: (card: Card) => void;
  onAddTokenToDeck?: (token: Card) => void;
  activeFormat?: DeckFormat;
  onUpdateCard?: (updatedCard: Card) => void;
  isTokenZone?: boolean;
  onUpdateCardZone?: (entryId: string, zone: DeckZone) => void;
}

interface Pile {
  key: string;
  /** Empty for the piles of an ungrouped deck, which carry no heading. */
  title: string;
  count: number;
  items: DeckCardGrouped[];
}

const CARD_DIMENSIONS_BY_SIZE: Record<CardSize, { width: string; height: string }> = {
  small: { width: '140px', height: '196px' },
  medium: { width: '180px', height: '251px' },
  large: { width: '220px', height: '307px' },
  xlarge: { width: '260px', height: '363px' }
};

/** Different cards per pile when the deck is not grouped: a column, not one tower of sixty. */
const UNGROUPED_PILE_SIZE = 8;

/**
 * The table view: the deck laid out on a table, one pile per group of the view's "Group by"
 * (type, mana value, colour), each card overlapping the one above so only its name strip shows.
 * By mana value it is the curve a deck is built along. It used to sort cards into zones of its
 * own ("battle", "support", "resources") that ignored "Group by", named nothing a player says,
 * listed empty zones and scrolled each zone sideways — and the grid already stacks copies.
 */
const DeckStackView = memo(function DeckStackView({
  groups,
  cardSize,
  isRemovable,
  onHoverEnter,
  onHoverMove,
  onHoverLeave,
  onRemoveFromDeck,
  onAddToDeck,
  onAddTokenToDeck,
  activeFormat,
  onUpdateCard,
  isTokenZone = false,
  onUpdateCardZone
}: DeckStackViewProps) {
  const { t } = useTranslation();
  const [selectedModalCard, setSelectedModalCard] = useState<Card | null>(null);

  const allCardsInDeck = useMemo(() => groups.flatMap((groupedCards) => groupedCards.cards), [groups]);
  const cardDimensions = CARD_DIMENSIONS_BY_SIZE[cardSize];

  const piles = useMemo<Pile[]>(() => {
    if (isTokenZone) {
      if (allCardsInDeck.length === 0) return [];
      return [
        {
          key: 'tokens',
          title: t('tokens.relatedTokens'),
          count: allCardsInDeck.length,
          items: groupCardsByUnique(allCardsInDeck)
        }
      ];
    }
    if (groups.length === 1 && groups[0].title === '') {
      return chunksOf(groupCardsByUnique(groups[0].cards), UNGROUPED_PILE_SIZE).map((items, index) => ({
        key: `pile-${index}`,
        title: '',
        count: items.reduce((sum, item) => sum + item.count, 0),
        items
      }));
    }
    return groups.map(({ title, cards }) => ({
      key: title,
      title,
      count: cards.length,
      items: groupCardsByUnique(cards)
    }));
  }, [groups, allCardsInDeck, isTokenZone, t]);

  const handleUpdateCard = (updatedCard: Card) => {
    setSelectedModalCard(updatedCard);
    onUpdateCard?.(updatedCard);
  };

  const boardStyle = {
    '--stack-card-width': cardDimensions.width,
    '--stack-card-height': cardDimensions.height
  } as CSSProperties;

  return (
    <div className="deck-stack-board" style={boardStyle}>
      {piles.length === 0 ? <p className="text-sm text-fg-muted py-4">{t('strategy.emptyZone')}</p> : null}

      {piles.map((pile) => (
        <section
          key={pile.key}
          className="deck-stack-column"
          aria-label={translateGroupTitle(pile.title, t) || undefined}
        >
          {pile.title ? <DeckGroupHeading title={pile.title} count={pile.count} /> : null}
          <div className="deck-stack-pile">
            {pile.items.map((item) => (
              <DeckStackPlaymatCard
                key={item.key}
                item={item}
                cardDimensions={cardDimensions}
                isRemovable={isRemovable}
                activeFormat={activeFormat}
                onSelectCard={setSelectedModalCard}
                onHoverEnter={onHoverEnter}
                onHoverMove={onHoverMove}
                onHoverLeave={onHoverLeave}
                onAddToDeck={onAddToDeck}
                onRemoveFromDeck={onRemoveFromDeck}
                onUpdateCardZone={onUpdateCardZone}
              />
            ))}
          </div>
        </section>
      ))}

      {selectedModalCard ? (
        <CardDetailModal
          card={selectedModalCard}
          imageUrl={getCardImageUrl(selectedModalCard)}
          onAddToDeck={isRemovable ? onAddToDeck : undefined}
          onAddTokenToDeck={onAddTokenToDeck}
          onClose={() => setSelectedModalCard(null)}
          siblings={piles.flatMap((pile) => pile.items.map((item) => item.card))}
          onStep={setSelectedModalCard}
          onSelectPrint={handleUpdateCard}
          isToken={isTokenZone}
          isDeckCard={true}
          deckCards={allCardsInDeck}
          onRemoveFromDeck={onRemoveFromDeck}
          isEditMode={isRemovable}
          deckRelatedTokens={
            isTokenZone ? allCardsInDeck.map((tokenCard) => ({ tokenCard, generatorCardName: '' })) : undefined
          }
        />
      ) : null}
    </div>
  );
});

export default DeckStackView;

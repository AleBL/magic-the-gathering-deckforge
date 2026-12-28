import { CSSProperties, useMemo, useState, memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { CardSize } from '../../types';
import { DeckZone } from '../../types/enums';
import { DeckFormat } from '../../types/Deck';
import {
  DeckCardGrouped,
  GroupedCards,
  getCardImageUrl,
  groupCardsByUnique,
  translateGroupTitle
} from '../../utils/deckGrouping';
import CardDetailModal from '../card/CardDetailModal';
import { DeckStackPlaymatCard } from './DeckStackPlaymatCard';
import { TypeEmblem } from '../icons';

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
  onUpdateCardZone?: (cardId: string, zone: DeckZone) => void;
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
      return [
        {
          key: 'tokens',
          title: t('tokens.relatedTokens'),
          count: allCardsInDeck.length,
          items: groupCardsByUnique(allCardsInDeck)
        }
      ].filter((pile) => pile.count > 0);
    }
    if (groups.length === 1 && groups[0].title === '') {
      const items = groupCardsByUnique(groups[0].cards);
      const chunks: Pile[] = [];
      for (let start = 0; start < items.length; start += UNGROUPED_PILE_SIZE) {
        const slice = items.slice(start, start + UNGROUPED_PILE_SIZE);
        chunks.push({
          key: `pile-${start}`,
          title: '',
          count: slice.reduce((sum, item) => sum + item.count, 0),
          items: slice
        });
      }
      return chunks;
    }
    return groups.map((group) => {
      return {
        key: group.title,
        title: translateGroupTitle(group.title, t),
        count: group.cards.length,
        items: groupCardsByUnique(group.cards)
      };
    });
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
        <section key={pile.key} className="deck-stack-column" aria-label={pile.title || undefined}>
          {pile.title ? (
            <h4 className="deck-group-heading">
              <TypeEmblem type={pile.key} />
              <span className="section-label">{pile.title}</span>
              <span className="section-count">{pile.count}</span>
            </h4>
          ) : null}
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

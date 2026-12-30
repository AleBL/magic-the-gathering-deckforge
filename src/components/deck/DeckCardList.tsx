import { CSSProperties, useState, useEffect, useCallback, useMemo, memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { CardSize } from '../../types';
import { DeckFormat } from '../../types/Deck';
import { DeckZone } from '../../types/enums';
import {
  GroupedCards,
  DeckCardGrouped,
  groupCardsByUnique,
  getCardImageUrl,
  translateGroupTitle
} from '../../utils/deckGrouping';
import { deckEntryId } from '../../utils/deckEntry';
import CardGrid from '../card/CardGrid';
import CardDetailModal from '../card/CardDetailModal';
import DeckCommandersHeader from './DeckCommandersHeader';
import { DeckCardListItem } from './DeckCardListItem';
import { useAnimatedList } from '../../hooks/useAnimatedList';
import { TypeEmblem } from '../icons';

interface AnimatedDeckCardGroupProps {
  cards: Card[];
  activeFormat?: DeckFormat;
  isRemovable: boolean;
  isTokenZone: boolean;
  onToggleCommander: (card: Card) => void;
  onUpdateCard: (card: Card) => void;
  onAddToDeck: (card: Card) => void;
  onRemoveFromDeck: (card: Card) => void;
  onSelectCard: (card: Card) => void;
  onHoverEnter: (card: Card, e: React.MouseEvent) => void;
  onHoverMove: (e: React.MouseEvent) => void;
  onHoverLeave: () => void;
}

/** Stable key extractor — an inline arrow here would change identity every render. */
const getGroupedCardKey = (entry: DeckCardGrouped) => entry.key;

/**
 * A dedicated component (not inlined in the groups.map below) because
 * useAnimatedList must run once per rendered group — calling a hook inside
 * a variable-length .map() would break the Rules of Hooks.
 */
function AnimatedDeckCardGroup({ cards, ...itemProps }: AnimatedDeckCardGroupProps) {
  const uniqueCards = useMemo(() => groupCardsByUnique(cards), [cards]);
  const animatedCards = useAnimatedList(uniqueCards, getGroupedCardKey, 200);

  return (
    <div className="deck-list-compact">
      {animatedCards.map(({ key, item: { count, card }, isLeaving, isEntering }) => (
        <DeckCardListItem
          key={key}
          card={card}
          count={count}
          isLeaving={isLeaving}
          isEntering={isEntering}
          {...itemProps}
        />
      ))}
    </div>
  );
}

interface DeckCardListProps {
  groups: GroupedCards[];
  commanders: Card[];
  cardSize: CardSize;
  viewMode: 'list' | 'grid';
  isRemovable: boolean;
  activeFormat?: DeckFormat;
  onUpdateCardZone?: (cardId: string, zone: DeckZone) => void;
  onAddToDeck: (card: Card) => void;
  onAddTokenToDeck?: (token: Card) => void;
  onRemoveFromDeck: (card: Card) => void;
  onToggleCommander: (card: Card) => void;
  onHoverEnter: (card: Card, e: React.MouseEvent) => void;
  onHoverMove: (e: React.MouseEvent) => void;
  onHoverLeave: () => void;
  onUpdateCard?: (updatedCard: Card) => void;
  isTokenZone?: boolean;
}

const DeckCardList = memo(function DeckCardList({
  groups,
  commanders,
  cardSize,
  viewMode,
  isRemovable,
  isTokenZone = false,
  activeFormat,
  onUpdateCardZone,
  onAddToDeck,
  onAddTokenToDeck,
  onRemoveFromDeck,
  onToggleCommander,
  onHoverEnter,
  onHoverMove,
  onHoverLeave,
  onUpdateCard
}: DeckCardListProps) {
  const { t } = useTranslation();
  const [selectedModalCard, setSelectedModalCard] = useState<Card | null>(null);
  const [showPrintsOnOpen, setShowPrintsOnOpen] = useState(false);

  // Sync selectedModalCard when groups change (e.g. after art update). Matched by entry,
  // not printing: after an art change other copies may now share the new printing id.
  useEffect(() => {
    if (!selectedModalCard) return;
    const allCards = groups.flatMap((g) => g.cards);
    const target = deckEntryId(selectedModalCard);
    const updated = allCards.find((c) => deckEntryId(c) === target);
    if (updated && updated !== selectedModalCard) {
      setSelectedModalCard(updated);
    }
  }, [groups, selectedModalCard]);

  // Wrap onUpdateCard to also update the modal card state immediately
  const handleUpdateCard = useCallback(
    (updatedCard: Card) => {
      setSelectedModalCard(updatedCard);
      onUpdateCard?.(updatedCard);
    },
    [onUpdateCard]
  );

  const handleUpdateCardPrint = useCallback((card: Card) => {
    setShowPrintsOnOpen(true);
    setSelectedModalCard(card);
  }, []);

  const handleSelectCardModal = useCallback((card: Card) => {
    setShowPrintsOnOpen(false);
    setSelectedModalCard(card);
  }, []);

  const siblings = useMemo(
    () => groupCardsByUnique([...commanders, ...groups.flatMap((group) => group.cards)]).map(({ card }) => card),
    [commanders, groups]
  );

  const commandersHeader = (
    <DeckCommandersHeader
      commanders={commanders}
      cardSize={cardSize}
      viewMode={viewMode}
      isRemovable={isRemovable}
      onHoverEnter={onHoverEnter}
      onHoverMove={onHoverMove}
      onHoverLeave={onHoverLeave}
      onToggleCommander={onToggleCommander}
      onAddToDeck={onAddToDeck}
      onRemoveFromDeck={onRemoveFromDeck}
      onCardSelect={setSelectedModalCard}
      onUpdateCard={handleUpdateCard}
      onChangeArt={handleUpdateCardPrint}
      activeFormat={activeFormat}
    />
  );

  // Shared by the list, the grid and the commanders above either of them.
  const sheet = selectedModalCard && (
    <CardDetailModal
      card={selectedModalCard}
      imageUrl={getCardImageUrl(selectedModalCard)}
      onAddToDeck={isRemovable ? onAddToDeck : undefined}
      onAddTokenToDeck={onAddTokenToDeck}
      onClose={() => setSelectedModalCard(null)}
      siblings={siblings}
      onStep={handleSelectCardModal}
      onSelectPrint={handleUpdateCard}
      isToken={isTokenZone}
      isDeckCard={true}
      deckCards={groups.flatMap((g) => g.cards)}
      onRemoveFromDeck={onRemoveFromDeck}
      isEditMode={isRemovable}
      defaultShowPrints={showPrintsOnOpen}
      deckRelatedTokens={
        isTokenZone ? groups.flatMap((g) => g.cards).map((c) => ({ tokenCard: c, generatorCardName: '' })) : undefined
      }
    />
  );

  if (viewMode === 'grid') {
    if (groups.length === 1 && groups[0].title === '') {
      return (
        <div className="space-y-6">
          {!isTokenZone && commandersHeader}
          <CardGrid
            cards={groups[0].cards}
            size={cardSize}
            onAddToDeck={isRemovable && !isTokenZone ? onAddToDeck : undefined}
            onAddTokenToDeck={onAddTokenToDeck}
            onRemoveFromDeck={isRemovable ? onRemoveFromDeck : undefined}
            showRemoveButton={isRemovable}
            isDeckCard={true}
            deckCards={groups[0].cards}
            onSelectPrint={onUpdateCard}
            isToken={isTokenZone}
            isEditMode={isRemovable}
            onUpdateCardZone={onUpdateCardZone}
            stackDuplicates={true}
          />
          {sheet}
        </div>
      );
    }
    return (
      <div className="space-y-6">
        {!isTokenZone && commandersHeader}
        <div className="deck-grid-flow" data-size={cardSize}>
          {groups.map((group) => {
            const title = translateGroupTitle(group.title, t);
            return (
              <div
                key={group.title}
                className="space-y-2"
                style={{ '--n': groupCardsByUnique(group.cards).length } as CSSProperties}
              >
                <h4 className="deck-group-heading">
                  <TypeEmblem type={group.title} />
                  <span className="section-label">{title}</span>
                  <span className="section-count">{group.cards.length}</span>
                </h4>
                <CardGrid
                  cards={group.cards}
                  size={cardSize}
                  onAddToDeck={isRemovable && !isTokenZone ? onAddToDeck : undefined}
                  onAddTokenToDeck={onAddTokenToDeck}
                  onRemoveFromDeck={isRemovable ? onRemoveFromDeck : undefined}
                  showRemoveButton={isRemovable}
                  isDeckCard={true}
                  deckCards={groups.flatMap((g) => g.cards)}
                  onSelectPrint={onUpdateCard}
                  isToken={isTokenZone}
                  isEditMode={isRemovable}
                  onUpdateCardZone={onUpdateCardZone}
                  stackDuplicates={true}
                />
              </div>
            );
          })}
        </div>
        {sheet}
      </div>
    );
  }

  // List view. Two columns, like a printed decklist, once the pane is 52rem wide: a container
  // query, so the narrow editor pane keeps one column at any window size. A group never breaks, so
  // four groups in three columns left the third one empty.
  return (
    <div className="space-y-6 @container">
      {!isTokenZone && commandersHeader}
      <div
        className={`space-y-6 @[52rem]:space-y-0 @[52rem]:columns-2 @[52rem]:gap-x-10 ${
          groups.length > 4 ? '@[74rem]:columns-3 @[74rem]:gap-x-7' : ''
        } ${groups.length > 6 ? '@[112rem]:columns-4' : ''}`}
      >
        {groups.map((group) => {
          const title = translateGroupTitle(group.title, t);

          return (
            <div key={group.title} className="space-y-2 @4xl:break-inside-avoid @4xl:mb-6">
              {title && (
                <h4 className="deck-group-heading select-none">
                  <TypeEmblem type={group.title} />
                  <span className="section-label">{title}</span>
                  <span className="section-count">{group.cards.length}</span>
                </h4>
              )}
              <AnimatedDeckCardGroup
                cards={group.cards}
                activeFormat={activeFormat}
                isRemovable={isRemovable}
                isTokenZone={isTokenZone}
                onToggleCommander={onToggleCommander}
                onUpdateCard={handleUpdateCardPrint}
                onAddToDeck={onAddToDeck}
                onRemoveFromDeck={onRemoveFromDeck}
                onSelectCard={handleSelectCardModal}
                onHoverEnter={onHoverEnter}
                onHoverMove={onHoverMove}
                onHoverLeave={onHoverLeave}
              />
            </div>
          );
        })}
      </div>

      {sheet}
    </div>
  );
});

export default DeckCardList;

import { memo, useEffect, useMemo, useRef } from 'react';
import { handleCardGridKeys, keepOneTabStop } from './gridKeys';
import CardItem from './CardItem';
import { DeckZone } from '../../types/enums';
import { Card } from '../../types/Card';
import { CardSize } from '../../types';
import { DeckFormat } from '../../types/Deck';
import { groupCardsByUnique } from '../../utils/deckGrouping';
import { CardAddBar } from './CardAddBar';
import { CardCollectionControls } from './CardCollectionControls';
import { CardPrintCaption } from './CardPrintCaption';
import { EnglishPrices } from '../../services/printingPrices';

/** Where the pointer rests on a card, for a preview beside it; `null` when it leaves. */
export type CardHoverHandler = (hover: { card: Card; x: number; y: number; over?: DOMRect } | null) => void;

interface CardGridProps {
  cards: Card[];
  size: CardSize;
  onAddToDeck?: (card: Card) => void;
  onAddTokenToDeck?: (token: Card) => void;
  onRemoveFromDeck?: (card: Card) => void;
  showRemoveButton?: boolean;
  activeFormat?: DeckFormat;
  isDeckCard?: boolean;
  deckCards?: Card[];
  onSelectPrint?: (updatedCard: Card) => void;
  isToken?: boolean;
  isEditMode?: boolean;
  onUpdateCardZone?: (cardId: string, zone: DeckZone) => void;
  stackDuplicates?: boolean;
  showCollectionControls?: boolean;
  collectionReadOnly?: boolean;
  /** Search results: the labelled add bar under each card (see CardItem). */
  showAddBar?: boolean;
  /** Copies per card name in the open deck. */
  inDeckCounts?: ReadonlyMap<string, number>;
  addTargetName?: string | null;
  isAddDraggable?: boolean;
  /** Search results: the printing and its price on a line under the card. */
  showPrintCaption?: boolean;
  /** English prices, by card id, for printings that have none of their own. */
  englishPrices?: ReadonlyMap<string, EnglishPrices | null>;
  /** Called as a mouse pointer enters, moves over and leaves a card's image. */
  onCardHover?: CardHoverHandler;
}

const GRID_CLASSES: Record<CardSize, string> = {
  small: 'card-grid-small',
  medium: 'card-grid-medium',
  large: 'card-grid-large',
  xlarge: 'card-grid-xlarge'
};

function CardGrid({
  cards,
  size,
  onAddToDeck,
  onAddTokenToDeck,
  onRemoveFromDeck,
  showRemoveButton = false,
  activeFormat,
  isDeckCard,
  deckCards,
  onSelectPrint,
  isToken,
  isEditMode,
  onUpdateCardZone,
  stackDuplicates = false,
  showCollectionControls = false,
  collectionReadOnly = false,
  showAddBar = false,
  inDeckCounts,
  addTargetName = null,
  isAddDraggable = false,
  showPrintCaption = false,
  englishPrices,
  onCardHover
}: CardGridProps) {
  const entries = useMemo(
    () =>
      stackDuplicates
        ? groupCardsByUnique(cards).map(({ key, count, card }) => ({ key, count, card }))
        : cards.map((card, index) => ({ key: `${card.id}-${index}`, count: 1, card })),
    [cards, stackDuplicates]
  );

  const siblings = useMemo(() => entries.map((entry) => entry.card), [entries]);

  const gridRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (showAddBar) keepOneTabStop(gridRef.current, document.activeElement);
  });

  return (
    // The keys act for the card button in focus; the grid itself is not a control.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      ref={gridRef}
      className={`${GRID_CLASSES[size]} ${showAddBar ? 'card-grid-adds' : ''}`}
      onKeyDown={showAddBar ? handleCardGridKeys : undefined}
      onFocus={showAddBar ? (event) => keepOneTabStop(gridRef.current, event.target) : undefined}
    >
      {entries.map(({ key, count, card }) => (
        <div
          data-card-cell
          key={key}
          className={`animate-fadeIn ${showAddBar ? 'card-arrives' : ''} ${count > 1 ? 'card-grid-stack-wrapper' : ''}`}
          data-stack-depth={count > 2 ? '3' : count > 1 ? '2' : '1'}
        >
          {count > 2 ? <div className="card-grid-stack-shadow card-grid-stack-shadow-two" /> : null}
          {count > 1 ? <div className="card-grid-stack-shadow card-grid-stack-shadow-one" /> : null}
          {/* Pointer events, mouse only: a touch has no hover, and its synthetic enter would
              leave a preview standing over the grid. A press hides it before the detail opens.
              Only from the cell's own DOM: the card's detail sheet is this cell's React child
              through a portal, and its moves would bubble here and raise the zoom over it. */}
          <div
            className={count > 1 ? 'card-grid-stack-top' : undefined}
            onPointerEnter={
              onCardHover
                ? (event) => {
                    if (event.pointerType === 'mouse' && event.currentTarget.contains(event.target as Node))
                      onCardHover({ card, x: event.clientX, y: event.clientY });
                  }
                : undefined
            }
            onPointerMove={
              onCardHover
                ? (event) => {
                    if (event.pointerType === 'mouse' && event.currentTarget.contains(event.target as Node))
                      onCardHover({ card, x: event.clientX, y: event.clientY });
                  }
                : undefined
            }
            onPointerLeave={onCardHover ? () => onCardHover(null) : undefined}
            onPointerDown={onCardHover ? () => onCardHover(null) : undefined}
          >
            <CardItem
              card={card}
              size={size}
              onAddToDeck={onAddToDeck}
              onAddTokenToDeck={onAddTokenToDeck}
              onRemoveFromDeck={onRemoveFromDeck}
              showRemoveButton={showRemoveButton}
              activeFormat={activeFormat}
              isDeckCard={isDeckCard}
              deckCards={deckCards}
              onSelectPrint={onSelectPrint}
              isToken={isToken}
              isEditMode={isEditMode}
              onUpdateCardZone={onUpdateCardZone}
              showCollectionControls={showCollectionControls}
              collectionReadOnly={collectionReadOnly}
              hideHoverAdd={showAddBar}
              isAddDraggable={isAddDraggable}
              siblings={siblings}
            />
            {count > 1 ? <span className="deck-stack-count-badge">{count}x</span> : null}
          </div>
          {showPrintCaption ? <CardPrintCaption card={card} englishPrices={englishPrices?.get(card.id)} /> : null}
          {/* In the search this row is about the open deck, and how many copies are owned is a seal on
              the card; in the collection it is about the copies. */}
          <div className="card-actions-row">
            {showAddBar && onAddToDeck ? (
              <CardAddBar
                card={card}
                onAdd={onAddToDeck}
                inDeckCount={inDeckCounts?.get(card.name) ?? 0}
                targetName={addTargetName}
              />
            ) : null}
            {showCollectionControls && !isToken ? (
              <CardCollectionControls card={card} variant={collectionReadOnly ? 'wishlist' : 'bar'} />
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

export default memo(CardGrid);

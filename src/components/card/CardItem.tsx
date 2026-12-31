import { useState, useMemo, memo } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshIcon } from '../icons';
import { Card } from '../../types/Card';
import { deckEntryId } from '../../utils/deckEntry';
import { CardSize } from '../../types';
import { DeckFormat } from '../../types/Deck';
import { DeckZone } from '../../types/enums';
import CardDetailModal from './CardDetailModal';
import { settlingPicture } from './settlingPicture';
import FlipCard from './FlipCard';
import { CardCollectionControls } from './CardCollectionControls';
import { CardItemStatusBadges } from './CardItemStatusBadges';
import { CardItemHoverControls } from './CardItemHoverControls';
import { getCardFaceImages, localizedCardName } from '../../utils/cardFaces';
import { useVisualEffects } from '../../hooks/useVisualEffects';
import { cardFormatStatus } from '../../utils/deckValidator';
import { getCardItemImageUrl } from '../../utils/cardImage';
import { growInto } from '../../utils/travel';

export interface CardItemProps {
  card: Card;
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
  onUpdateCardZone?: (entryId: string, zone: DeckZone) => void;
  isEditMode?: boolean;
  /** Shows the own/wishlist overlay controls (search results & collection view). */
  showCollectionControls?: boolean;
  /** Turns those controls into a read-only owned count (while a deck is open). */
  collectionReadOnly?: boolean;
  /** Search results with the add bar under them (CardGrid) drop the hover "+". */
  hideHoverAdd?: boolean;
  /** Lets a (non-deck) search result be dragged into the deck editor. Emits the
   *  full card as JSON under a custom MIME so it never collides with the
   *  zone-move drag (which carries only the deck card id via `text/plain`). */
  isAddDraggable?: boolean;
  /** The grid's cards in order, for the sheet's previous and next. */
  siblings?: Card[];
}

/** Custom drag MIME for adding a searched card to the deck by drag-and-drop. */
export const ADD_CARD_DRAG_TYPE = 'application/x-mtg-add-card';

function CardItem({
  card,
  size,
  onAddToDeck,
  onAddTokenToDeck,
  onRemoveFromDeck,
  showRemoveButton = false,
  activeFormat,
  isDeckCard = false,
  deckCards = [],
  onSelectPrint,
  isToken = false,
  isEditMode = false,
  onUpdateCardZone,
  showCollectionControls = false,
  collectionReadOnly = false,
  hideHoverAdd,
  isAddDraggable = false,
  siblings
}: CardItemProps) {
  const { t } = useTranslation();
  const { motionEnabled } = useVisualEffects();
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  // The card the sheet walked to from this one; null while it shows this one.
  const [steppedCard, setSteppedCard] = useState<Card | null>(null);
  const shownCard = steppedCard ?? card;
  const name = localizedCardName(card);
  const [isFlipped, setIsFlipped] = useState(false);
  // A failed or empty image leaves a named card-shaped placeholder instead of a blank frame.
  const [imageFailed, setImageFailed] = useState(false);

  const faceImages = useMemo(() => getCardFaceImages(card), [card]);
  const canFlip = faceImages !== null;

  const imageUrl = useMemo(() => getCardItemImageUrl(card, size), [card, size]);

  // Shared with the deck list and the stack view: a rule that invalidates a deck has to mark
  // the card everywhere the card is drawn, not in whichever surface remembered to check.
  const formatStatus = useMemo(() => cardFormatStatus(card, activeFormat), [card, activeFormat]);
  const isBanned = formatStatus === 'banned';
  const isRestricted = formatStatus === 'restricted';
  const isInvalid = formatStatus === 'invalid';

  const isDraggable = isDeckCard && isEditMode && !isToken;
  // A search result can be dragged to add it, but only when it isn't already a
  // draggable deck card (whose drag means "move between zones").
  const canAddDrag = isAddDraggable && !isDraggable;

  const imageClassName = `card-image-content transition duration-300 ${
    isToken && card.isActive === false
      ? 'opacity-40 grayscale-[40%] brightness-[75%] rounded-[4.5%]'
      : isBanned
        ? 'opacity-50 grayscale-[40%] brightness-[75%] border-2 border-danger rounded-[4.5%]'
        : isRestricted
          ? 'border-2 border-warning rounded-[4.5%]'
          : 'rounded-[4.5%]'
  }`;

  // The page's ink for the shadow, not black: the No Glow rule's small neutral shadows.
  const imageStyle = {
    boxShadow: '0 4px 6px -1px rgb(39 28 21 / 0.14), 0 2px 4px -1px rgb(39 28 21 / 0.08)'
  };

  return (
    <div
      className={`card-item-wrapper group relative ${isBanned ? 'border-danger' : ''} ${isToken && card.isActive === false ? 'opacity-75' : ''} ${isDraggable || canAddDrag ? 'cursor-grab active:cursor-grabbing' : ''}`}
      draggable={isDraggable || canAddDrag}
      onDragStart={
        isDraggable
          ? (e) => {
              e.dataTransfer.setData('text/plain', deckEntryId(card));
              e.dataTransfer.effectAllowed = 'move';
              (e.currentTarget as HTMLElement).style.opacity = '0.5';
            }
          : canAddDrag
            ? (e) => {
                e.dataTransfer.setData(ADD_CARD_DRAG_TYPE, JSON.stringify(card));
                e.dataTransfer.effectAllowed = 'copy';
                (e.currentTarget as HTMLElement).style.opacity = '0.5';
              }
            : undefined
      }
      onDragEnd={
        isDraggable || canAddDrag
          ? (e) => {
              (e.currentTarget as HTMLElement).style.opacity = '1';
            }
          : undefined
      }
    >
      <CardItemStatusBadges
        isCommander={Boolean(card.isCommander)}
        isBanned={isBanned}
        isRestricted={isRestricted}
        isInvalid={isInvalid}
        isInactiveToken={isToken && card.isActive === false}
      />

      <button
        type="button"
        onClick={(event) =>
          growInto(event.currentTarget, () => {
            setSteppedCard(null);
            setIsDetailOpen(true);
          })
        }
        className={`card-image-button animate-fadeIn relative group-hover:z-20`}
        aria-label={name}
      >
        {canFlip && faceImages ? (
          <FlipCard
            frontSrc={faceImages.front}
            backSrc={faceImages.back}
            isFlipped={isFlipped}
            alt={name}
            animated={motionEnabled}
            imgClassName={imageClassName}
            imgStyle={imageStyle}
          />
        ) : !imageUrl || imageFailed ? (
          <div
            className={`${imageClassName} flex aspect-[5/7] w-full flex-col justify-between rounded-lg border border-line-strong bg-surface-2 p-3 text-left`}
            role="img"
            aria-label={name}
          >
            <span className="text-sm font-semibold text-fg line-clamp-3">{name}</span>
            <span className="text-xs text-fg-muted line-clamp-2">{card.type_line}</span>
          </div>
        ) : (
          <img
            src={imageUrl}
            alt={name}
            className={imageClassName}
            style={imageStyle}
            loading="lazy"
            {...settlingPicture}
            onError={() => setImageFailed(true)}
          />
        )}
      </button>

      {/* Flip button for double-faced cards */}
      {canFlip && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsFlipped((prev) => !prev);
          }}
          className={`flip-toggle-btn absolute bottom-2 left-2 z-30 w-9 h-9 sm:w-7 sm:h-7 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 text-white shadow-lg flex items-center justify-center ${isFlipped ? 'is-flipped' : ''}`}
          title={t('cardDetails.flipAction')}
          aria-label={t('cardDetails.flipAction')}
          aria-pressed={isFlipped}
        >
          <RefreshIcon className="text-xs" />
        </button>
      )}

      {showCollectionControls && !isToken && (
        <CardCollectionControls card={card} variant="overlay" readOnly={collectionReadOnly} />
      )}

      <CardItemHoverControls
        card={card}
        showRemoveButton={showRemoveButton}
        onAddToDeck={onAddToDeck}
        hideAdd={hideHoverAdd}
        onRemoveFromDeck={onRemoveFromDeck}
        onUpdateCardZone={onUpdateCardZone}
      />

      {isDetailOpen && (
        <CardDetailModal
          card={shownCard}
          imageUrl={getCardItemImageUrl(shownCard, 'medium')}
          siblings={siblings}
          onStep={setSteppedCard}
          onAddToDeck={onAddToDeck}
          onAddTokenToDeck={onAddTokenToDeck}
          onClose={() => setIsDetailOpen(false)}
          onSelectPrint={
            onSelectPrint
              ? (updated) => {
                  setSteppedCard((current) => current && updated);
                  onSelectPrint(updated);
                }
              : undefined
          }
          isToken={isToken}
          isDeckCard={isDeckCard}
          deckCards={deckCards}
          onRemoveFromDeck={onRemoveFromDeck}
          isEditMode={isEditMode}
          showCollectionControls={showCollectionControls}
          deckRelatedTokens={isToken ? deckCards.map((c) => ({ tokenCard: c, generatorCardName: '' })) : undefined}
        />
      )}
    </div>
  );
}

export default memo(CardItem);

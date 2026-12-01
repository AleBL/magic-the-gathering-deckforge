import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { LuBan, LuCircleX, LuCrown, LuMinus, LuPalette, LuPlus, LuTrash2, LuTriangleAlert } from 'react-icons/lu';
import { Card } from '../../types/Card';
import { DeckFormat } from '../../types/Deck';
import { getCardArtCropUrl } from '../../utils/deckGrouping';
import { localizedCardName } from '../../utils/cardFaces';
import { parseTextWithSymbols } from '../../utils/symbolHelper';
import { cardFormatStatus } from '../../utils/deckValidator';

interface DeckCardListItemProps {
  card: Card;
  count: number;
  activeFormat?: DeckFormat;
  isRemovable: boolean;
  isTokenZone: boolean;
  isLeaving?: boolean;
  onToggleCommander: (card: Card) => void;
  onUpdateCard?: (card: Card) => void;
  onAddToDeck: (card: Card) => void;
  onRemoveFromDeck: (card: Card) => void;
  onSelectCard: (card: Card) => void;
  onHoverEnter: (card: Card, e: React.MouseEvent) => void;
  onHoverMove: (e: React.MouseEvent) => void;
  onHoverLeave: () => void;
}

export const DeckCardListItem = memo(function DeckCardListItem({
  card,
  count,
  activeFormat,
  isRemovable,
  isTokenZone,
  isLeaving = false,
  onToggleCommander,
  onUpdateCard,
  onAddToDeck,
  onRemoveFromDeck,
  onSelectCard,
  onHoverEnter,
  onHoverMove,
  onHoverLeave
}: DeckCardListItemProps) {
  const { t } = useTranslation();

  // One source of truth, so a rule that can invalidate the deck cannot be missing here.
  const formatStatus = cardFormatStatus(card, activeFormat);
  const isBanned = formatStatus === 'banned';
  const isRestricted = formatStatus === 'restricted';
  const isInvalid = formatStatus === 'invalid';

  const artCropUrl = getCardArtCropUrl(card);
  const displayName = localizedCardName(card);

  // Only legendary cards (on any face) can be commanders.
  const isLegendary =
    /legendary/i.test(card.type_line ?? '') ||
    (card.card_faces ?? []).some((face) => /legendary/i.test(face.type_line ?? ''));

  return (
    <div className={isLeaving ? 'motion-row-leaving' : 'animate-fadeIn'}>
      <div
        role="button"
        tabIndex={0}
        aria-label={displayName}
        className={`group relative overflow-hidden transition duration-200 h-11 border-b border-line-strong cursor-pointer ${
          isBanned
            ? 'ring-1 ring-inset ring-danger/40 bg-danger-soft '
            : isRestricted
              ? 'ring-1 ring-inset ring-warning/40 bg-warning-soft '
              : 'bg-surface-1 hover:bg-surface-2 '
        }`}
        draggable={isRemovable && !isTokenZone}
        onDragStart={(e) => {
          if (isRemovable && !isTokenZone) {
            e.dataTransfer.setData('text/plain', card.id);
            e.dataTransfer.effectAllowed = 'move';
            // Hide the floating card preview so it doesn't cover the zone tabs
            // you're dragging onto.
            onHoverLeave();
          }
        }}
        onClick={() => onSelectCard(card)}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectCard(card);
          }
        }}
        onMouseEnter={(e) => onHoverEnter(card, e)}
        onMouseMove={onHoverMove}
        onMouseLeave={onHoverLeave}
      >
        {/*
          A strip of art on the trailing edge, faded out with a mask.

          It used to be the full-bleed art with a 75-95% scrim laid over it, which washed the
          whole row into a blur and made the text sit on a muddy background. Confining the art
          to the side it can afford, and fading it with a mask instead of covering it with a
          gradient, keeps the artwork sharp where it shows and the text on a flat surface.
        */}
        {artCropUrl ? (
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 z-0 w-2/5 bg-no-repeat bg-cover opacity-70 group-hover:opacity-90 transition-opacity duration-200"
            style={{
              backgroundImage: `url(${artCropUrl})`,
              backgroundPosition: '50% 25%',
              maskImage: 'linear-gradient(to right, transparent, black 55%)',
              WebkitMaskImage: 'linear-gradient(to right, transparent, black 55%)'
            }}
          />
        ) : null}

        {/* Content */}
        <div className="relative z-20 flex items-center justify-between h-full px-2">
          <div className="flex items-center min-w-0 pr-2">
            <span
              className={`font-semibold w-6 text-center text-sm mr-1 shrink-0 ${isBanned ? 'text-danger ' : 'text-fg-secondary '}`}
            >
              {count}
            </span>
            <span
              className={`font-semibold truncate text-sm hover:text-accent transition-colors drop-shadow-sm ${isBanned ? 'text-danger font-semibold' : 'text-fg '}`}
            >
              {displayName}
            </span>

            {card.isCommander && (
              <span className="deck-card-status-chip-commander ml-2">
                <LuCrown className="text-warning shrink-0 text-[10px]" />
                {t('cardDetails.commanderBadge')}
              </span>
            )}
            {isBanned && (
              <span className="deck-card-status-chip-banned ml-2">
                <LuBan className="text-danger text-[9px] shrink-0" />
                {t('cardDetails.banned')}
              </span>
            )}
            {isRestricted && (
              <span className="deck-card-status-chip-restricted ml-2">
                <LuTriangleAlert className="text-warning text-[9px] shrink-0" />
                {t('cardDetails.restricted')}
              </span>
            )}
            {isInvalid && (
              <span className="deck-card-status-chip-invalid ml-2" title={t('cardDetails.invalidInFormatHint')}>
                <LuCircleX className="text-accent text-[9px] shrink-0" />
                {t('cardDetails.invalidInFormat')}
              </span>
            )}
          </div>
          <div
            className="flex items-center gap-3 shrink-0 drop-shadow-md"
            onMouseEnter={onHoverLeave}
            onMouseLeave={(e) => onHoverEnter(card, e)}
          >
            {card.mana_cost && (
              <span className="flex items-center gap-0.5 mr-2 drop-shadow-md">
                {parseTextWithSymbols(card.mana_cost)}
              </span>
            )}

            {/* Quick Edit Buttons on Hover */}
            {isRemovable && (
              // Only guards against triggering the row's onSelectCard; the buttons/select inside are the real interactive surface.
              // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
              <div
                className="flex items-center gap-1 transition-opacity duration-200"
                onClick={(e) => e.stopPropagation()}
              >
                {activeFormat === 'commander' && !isTokenZone && isLegendary && (
                  <button
                    type="button"
                    onClick={() => onToggleCommander(card)}
                    className="deck-quick-action-commander"
                    title={card.isCommander ? t('cardDetails.removeAsCommander') : t('cardDetails.setAsCommander')}
                    aria-label={card.isCommander ? t('cardDetails.removeAsCommander') : t('cardDetails.setAsCommander')}
                  >
                    <LuCrown className="text-xs" />
                  </button>
                )}

                {onUpdateCard && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateCard(card);
                    }}
                    className="deck-quick-action-art"
                    title={t('cardDetails.changeArt')}
                    aria-label={t('cardDetails.changeArt')}
                  >
                    <LuPalette className="text-xs" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onAddToDeck(card)}
                  className="deck-quick-action-add"
                  title={t('cardDetails.addCopy')}
                  aria-label={t('cardDetails.addCopy')}
                >
                  <LuPlus className="text-xs" />
                </button>

                {!isTokenZone && (
                  <button
                    type="button"
                    onClick={() => onRemoveFromDeck(card)}
                    className="deck-quick-action-remove"
                    title={t('cardDetails.removeCopy')}
                    aria-label={t('cardDetails.removeCopy')}
                  >
                    <LuMinus className="text-xs" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (isTokenZone) {
                      onRemoveFromDeck(card);
                    } else {
                      for (let copyIndex = 0; copyIndex < count; copyIndex++) {
                        onRemoveFromDeck(card);
                      }
                    }
                  }}
                  className="deck-quick-action-delete"
                  title={isTokenZone ? t('tokens.deleteToken') : t('cardDetails.deleteCard')}
                  aria-label={isTokenZone ? t('tokens.deleteToken') : t('cardDetails.deleteCard')}
                >
                  <LuTrash2 className="text-xs" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

import { memo, useId, useState } from 'react';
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
  /** Just added (not one the deck opened with): the row opens with a fading tint. */
  isEntering?: boolean;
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
  isEntering = false,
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
  const countId = useId();

  // Only legendary cards (on any face) can be commanders.
  const isLegendary =
    /legendary/i.test(card.type_line ?? '') ||
    (card.card_faces ?? []).some((face) => /legendary/i.test(face.type_line ?? ''));

  // The copies count rolls to its new number when it changes, not when the deck opens.
  const [openedWithCount] = useState(count);

  return (
    <div
      data-deck-card-id={card.id}
      className={isLeaving ? 'motion-row-leaving' : isEntering ? 'motion-row-entering' : undefined}
    >
      {/* The row is not itself a button: it holds the quick actions, and a button inside a
          button is announced as one control with the others lost. The name is the button for
          keyboards and screen readers; a mouse click anywhere else on the row still opens the
          card, which is a convenience on top of that button, not a second control. */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events */}
      <div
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
        onClick={(e) => {
          // The buttons inside handle their own clicks, the name's included.
          if ((e.target as HTMLElement).closest('button')) return;
          onSelectCard(card);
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
            className="art-fade-right absolute inset-y-0 right-0 z-0 w-2/5 bg-no-repeat bg-cover opacity-70 group-hover:opacity-90 transition-opacity duration-200"
            style={{
              backgroundImage: `url(${artCropUrl})`,
              backgroundPosition: '50% 25%'
            }}
          />
        ) : null}

        {/* Content */}
        <div className="relative z-20 flex items-center justify-between h-full px-2">
          <div className="flex items-center min-w-0 pr-2">
            <span
              aria-hidden="true"
              className={`deck-card-qty font-semibold w-6 text-center text-sm mr-1 shrink-0 tabular-nums ${isBanned ? 'text-danger ' : 'text-fg-secondary '}`}
            >
              <span key={count} className={count === openedWithCount ? undefined : 'count-roll'}>
                {count}
              </span>
            </span>
            <span id={countId} className="sr-only">
              {t('cardDetails.copiesInDeck', { count })}
            </span>
            <button
              type="button"
              onClick={() => onSelectCard(card)}
              aria-describedby={countId}
              // The ::after only draws the focus ring round the whole row; clicks pass through it
              // to the row. No filter or overflow here, or it would shrink to the name's box.
              className={`flex min-w-0 text-left font-semibold text-sm hover:text-accent transition-colors focus-visible:outline-none after:pointer-events-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-focus ${isBanned ? 'text-danger' : 'text-fg'}`}
            >
              <span className="deck-card-name truncate drop-shadow-sm">{displayName}</span>
            </button>

            {card.isCommander && (
              <span className="deck-card-status-chip-commander ml-2">
                <LuCrown className="text-warning shrink-0 text-xs" />
                {t('cardDetails.commanderBadge')}
              </span>
            )}
            {isBanned && (
              <span className="deck-card-status-chip-banned ml-2">
                <LuBan className="text-danger text-xs shrink-0" />
                {t('cardDetails.banned')}
              </span>
            )}
            {isRestricted && (
              <span className="deck-card-status-chip-restricted ml-2">
                <LuTriangleAlert className="text-warning text-xs shrink-0" />
                {t('cardDetails.restricted')}
              </span>
            )}
            {isInvalid && (
              <span className="deck-card-status-chip-invalid ml-2" title={t('cardDetails.invalidInFormatHint')}>
                <LuCircleX className="text-accent text-xs shrink-0" />
                {t('cardDetails.invalidInFormat')}
              </span>
            )}
          </div>
          {/* Above the name's stretched hit area, so these stay their own targets. */}
          <div
            className="relative z-10 flex items-center gap-3 shrink-0 drop-shadow-md"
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
                    aria-label={`${card.isCommander ? t('cardDetails.removeAsCommander') : t('cardDetails.setAsCommander')}: ${displayName}`}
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
                    // On a phone the row keeps one stepper; art and removal are in the card's sheet.
                    className="deck-quick-action-art deck-quick-action-phone-hidden"
                    title={t('cardDetails.changeArt')}
                    aria-label={t('cardDetails.changeArtOf', { name: displayName })}
                  >
                    <LuPalette className="text-xs" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onAddToDeck(card)}
                  className="deck-quick-action-add deck-quick-action-stepper"
                  title={t('cardDetails.addCopy')}
                  aria-label={t('cardDetails.addCopyOf', { name: displayName })}
                >
                  <LuPlus className="text-xs" />
                </button>

                {!isTokenZone && (
                  <button
                    type="button"
                    onClick={() => onRemoveFromDeck(card)}
                    className="deck-quick-action-remove deck-quick-action-stepper"
                    title={t('cardDetails.removeCopy')}
                    aria-label={t('cardDetails.removeCopyOf', { name: displayName })}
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
                  // Tokens have no minus button, so on a phone their delete stays.
                  className={`deck-quick-action-delete ${isTokenZone ? '' : 'deck-quick-action-phone-hidden'}`}
                  title={isTokenZone ? t('tokens.deleteToken') : t('cardDetails.deleteCard')}
                  aria-label={
                    isTokenZone
                      ? `${t('tokens.deleteToken')}: ${displayName}`
                      : t('cardDetails.deleteCardOf', { name: displayName })
                  }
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

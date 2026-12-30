import { localizedCardName } from '../../utils/cardFaces';
import { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { LuMinus, LuPlus } from 'react-icons/lu';
import { BanIcon, ErrorIcon, WarningIcon } from '../icons';
import { Card } from '../../types/Card';
import { DeckZone } from '../../types/enums';
import { DeckFormat } from '../../types/Deck';
import { getCardImageUrl } from '../../utils/deckGrouping';
import { cardFormatStatus } from '../../utils/deckValidator';

interface DeckStackPlaymatCardProps {
  readonly item: { name: string; count: number; card: Card };
  readonly cardDimensions: { width: string; height: string };
  readonly isRemovable: boolean;
  readonly activeFormat?: DeckFormat;
  readonly onSelectCard: (card: Card) => void;
  readonly onHoverEnter: (card: Card, e: React.MouseEvent) => void;
  readonly onHoverMove: (e: React.MouseEvent) => void;
  readonly onHoverLeave: () => void;
  readonly onAddToDeck: (card: Card) => void;
  readonly onRemoveFromDeck: (card: Card) => void;
  readonly onUpdateCardZone?: (cardId: string, zone: DeckZone) => void;
}

/**
 * One card in a pile of the table view: it overlaps the card above it so only its name strip
 * shows, with the copies in a gilt pill on that strip; pointing at it (or tabbing into it)
 * lifts the whole card, with its legality badge and the hover-only copy and zone controls.
 */
export function DeckStackPlaymatCard({
  item,
  cardDimensions,
  isRemovable,
  activeFormat,
  onSelectCard,
  onHoverEnter,
  onHoverMove,
  onHoverLeave,
  onAddToDeck,
  onRemoveFromDeck,
  onUpdateCardZone
}: DeckStackPlaymatCardProps) {
  const { t } = useTranslation();
  const { count, card } = item;
  const imageUrl = getCardImageUrl(card);
  const status = cardFormatStatus(card, activeFormat);
  const isBanned = status === 'banned';
  const isRestricted = status === 'restricted';
  const isInvalid = status === 'invalid';
  const dynamicCardStyle = {
    '--stack-card-width': cardDimensions.width,
    '--stack-card-height': cardDimensions.height
  } as CSSProperties;

  return (
    <div className="deck-pile-card group" style={dynamicCardStyle}>
      {count > 1 ? (
        <span className="deck-pile-count" aria-hidden="true">
          {count}
        </span>
      ) : null}

      <div
        role="button"
        tabIndex={0}
        aria-label={count > 1 ? `${count} × ${localizedCardName(card)}` : localizedCardName(card)}
        className={`deck-stack-main-card ${
          isBanned ? 'border-danger' : isRestricted ? 'border-warning' : 'border-line-strong hover:border-accent/50'
        }`}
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
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={card.name}
            loading="lazy"
            decoding="async"
            className={`w-full h-full object-cover pointer-events-none select-none transition duration-300 ${
              isBanned ? 'opacity-50 grayscale-[40%] brightness-[75%]' : ''
            }`}
          />
        ) : (
          <div
            className={`p-2.5 text-left h-full flex flex-col justify-between ${isBanned ? 'bg-danger-soft ' : 'bg-surface-2 '}`}
          >
            <span
              className={`text-xs font-semibold block leading-tight truncate-2-lines ${isBanned ? 'text-danger ' : 'text-fg '}`}
            >
              {localizedCardName(card)}
            </span>
            <span className="text-xs text-warning font-mono font-semibold">{card.mana_cost}</span>
          </div>
        )}

        {isBanned ? (
          <div className="deck-stack-status-badge deck-stack-status-badge-banned">
            <BanIcon className="text-xs shrink-0" />
            <span>{t('cardDetails.banned')}</span>
          </div>
        ) : null}

        {isRestricted ? (
          <div className="deck-stack-status-badge deck-stack-status-badge-restricted">
            <WarningIcon className="text-xs shrink-0" />
            <span>{t('cardDetails.restricted')}</span>
          </div>
        ) : null}

        {isInvalid ? (
          <div
            className="deck-stack-status-badge bg-surface-3 text-fg border border-accent/50"
            title={t('cardDetails.invalidInFormatHint')}
          >
            <ErrorIcon className="text-xs shrink-0" />
            <span>{t('cardDetails.invalidInFormat')}</span>
          </div>
        ) : null}

        {isRemovable ? (
          <div className="absolute top-1.5 right-1.5 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity z-20 items-end">
            <div className="card-tools card-tools-small">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveFromDeck(card);
                }}

                title={t('cardDetails.removeCopy')}
              >
                <LuMinus className="text-xs" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToDeck(card);
                }}

                title={t('cardDetails.addCopy')}
              >
                <LuPlus className="text-xs" />
              </button>
            </div>

            {onUpdateCardZone && card.zone ? (
              <div className="card-tools card-tools-small card-tools-column">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateCardZone(card.id, DeckZone.MAIN);
                  }}
                  aria-pressed={card.zone === DeckZone.MAIN}
                  title={t('deck.printFilters.main')}
                >
                  M
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateCardZone(card.id, DeckZone.SIDEBOARD);
                  }}
                  aria-pressed={card.zone === DeckZone.SIDEBOARD}
                  title={t('deck.printFilters.sideboard')}
                >
                  S
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateCardZone(card.id, DeckZone.MAYBEBOARD);
                  }}
                  aria-pressed={card.zone === DeckZone.MAYBEBOARD}
                  title={t('deck.printFilters.maybeboard')}
                >
                  ?
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

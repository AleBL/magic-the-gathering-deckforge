import { memo, useCallback, useRef, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LuEllipsis } from 'react-icons/lu';
import { InfoIcon } from '../icons';
import { PlaytestCardFace } from './PlaytestCardFace';
import { usePlaytestContext } from './PlaytestContext';
import { dragSource, usePlaytestDrop } from './usePlaytestDrop';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { Card } from '../../types/Card';
import { PlaytestCard } from '../../types/Playtest';
import { PLAYTEST_HAND_CARD_SIZE_CLASSES } from '../../constants';
import { localizedCardName } from '../../utils/cardFaces';
import { pressable } from '../../utils/pressable';
import { isLandCard } from '../../utils/deckStatistics';
import { CardHoverZoom } from '../card/CardHoverZoom';
import type { CardHoverHandler } from '../card/CardGrid';
import { travelName } from '../../utils/travel';
import { availableMana, canCast } from '../../utils/availableMana';
import { getSymbolUrl } from '../../utils/symbolHelper';

const PlaytestHandCard = memo(
  ({
    playtestCard,
    isCastable,
    isSelected,
    isMulliganPhase,
    onPress,
    onOpenMenu,
    onShowDetails
  }: {
    playtestCard: PlaytestCard;
    isCastable: boolean;
    isSelected: boolean;
    isMulliganPhase: boolean;
    onPress: (id: string) => void;
    onOpenMenu: (event: MouseEvent, id: string) => void;
    onShowDetails: (card: Card) => void;
  }) => {
    const { t } = useTranslation();
    const { playtestId, card } = playtestCard;
    const name = localizedCardName(card);

    return (
      <div className="group relative" style={{ viewTransitionName: travelName(playtestId) }}>
        <div
          {...pressable(() => onPress(playtestId))}
          {...dragSource({ id: playtestId, source: 'hand' })}
          aria-label={isCastable ? `${name}, ${t('playtest.castable')}` : name}
          draggable={!isMulliganPhase}
          onContextMenu={(event) => onOpenMenu(event, playtestId)}
          className={`relative ${PLAYTEST_HAND_CARD_SIZE_CLASSES} rounded-xl overflow-hidden shadow-lg border bg-slate-900 transition-[transform,border-color] duration-150 select-none cursor-pointer ${isMulliganPhase ? 'hover:border-select' : 'hover:-translate-y-0.5 hover:border-accent'} ${isSelected ? 'border-select ring-2 ring-select/50 scale-95 opacity-80' : 'border-line-strong '}`}
        >
          <PlaytestCardFace card={card} />

          {isMulliganPhase ? (
            <div
              className={`absolute inset-0 flex items-center justify-center transition ${isSelected ? 'bg-warning-soft' : 'bg-black/10 hover:bg-black/0'}`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center font-semibold text-xs border ${isSelected ? 'bg-warning-fill border-warning text-on-warning' : 'bg-surface-1/80 border-line-strong text-fg-secondary'}`}
              >
                {isSelected ? '✓' : ''}
              </div>
            </div>
          ) : null}
        </div>

        {!isMulliganPhase ? (
          <>
            <button
              type="button"
              onClick={() => onShowDetails(card)}
              title={t('cardDetails.viewCardDetails')}
              // Seven hands of "View details" and "More actions" told a screen reader nothing.
              aria-label={`${t('cardDetails.viewCardDetails')}: ${name}`}
              className="touch-hitarea absolute -top-3 -left-2.5 sm:-top-2.5 sm:-left-2 w-7 h-7 sm:w-5.5 sm:h-5.5 rounded-full flex pointer-coarse:hidden items-center justify-center bg-surface-1 border border-line shadow-lg text-fg-secondary hover:text-accent hover:border-line-strong opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity z-20 text-xs cursor-pointer"
            >
              <InfoIcon />
            </button>
            <button
              type="button"
              onClick={(event) => onOpenMenu(event, playtestId)}
              title={t('common.moreActions')}
              aria-label={`${t('common.moreActions')}: ${name}`}
              className="playtest-hand-more touch-hitarea absolute -top-3 -right-2.5 sm:-top-2.5 sm:-right-2 w-7 h-7 sm:w-5.5 sm:h-5.5 rounded-full flex items-center justify-center bg-surface-1 border border-line shadow-lg text-fg-secondary hover:text-fg hover:border-line-strong opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity z-20 text-xs cursor-pointer"
            >
              <LuEllipsis />
            </button>
          </>
        ) : null}
      </div>
    );
  }
);

PlaytestHandCard.displayName = 'PlaytestHandCard';

export function PlaytestHand() {
  const { t } = useTranslation();
  const isCoarse = useMediaQuery('(pointer: coarse)');
  const {
    hand,
    battlefield,
    handleReturnToHand,
    handlePlayCard,
    handleToggleCardSelection,
    openCardMenu,
    isMulliganPhase,
    isHandOffered,
    handleMulligan,
    isNextMulliganFree,
    handleKeepHand,
    selectedToBottom,
    setSelectedDetailCard
  } = usePlaytestContext();
  const { isOver, dropProps } = usePlaytestDrop('hand', ({ id, source }) => {
    if (source === 'battlefield') handleReturnToHand(id, source);
  });
  const mana = availableMana(battlefield);
  const manaColors = ['W', 'U', 'B', 'R', 'G', 'C'].filter((color) => mana.some((colors) => colors.includes(color)));
  const isPlaying = !isMulliganPhase && !isHandOffered;
  const castable = new Set(isPlaying ? hand.filter(({ card }) => canCast(card, mana)) : []);
  const landCount = hand.filter(({ card }) => isLandCard(card)).length;

  // The card the mouse rests on opens large beside the pointer, as in the search: a hand
  // card's text cannot be read at its size, and reading it meant playing or opening it.
  const hoverZoomRef = useRef<CardHoverHandler | null>(null);
  const zoomOn = (card: Card) => (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const over = event.currentTarget.getBoundingClientRect();
    hoverZoomRef.current?.({ card, x: event.clientX, y: event.clientY, over });
  };
  const zoomOff = () => hoverZoomRef.current?.(null);

  const handleOpenMenu = useCallback(
    (event: MouseEvent, playtestId: string) => {
      hoverZoomRef.current?.(null);
      openCardMenu(event, playtestId, 'hand');
    },
    [openCardMenu]
  );

  return (
    <div
      className={`playtest-hand shrink-0 rounded-2xl p-3 max-sm:overflow-y-auto transition-colors duration-150 ${
        // The question comes with the whole hand in view: the board above is still empty.
        isHandOffered ? 'playtest-hand-offered' : 'max-sm:max-h-[42%]'
      } ${
        isOver
          ? 'border-2 border-dashed border-success bg-success-soft shadow-lg ring-2 ring-success/40'
          : 'border-[1.5px] border-dashed border-gilt-line/60'
      }`}
      {...dropProps}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 select-none">
        <span className="font-display text-[length:calc(1rem*var(--text-k))] tracking-[0.05em] text-accent">
          {t('playtest.hand')} ({hand.length})
        </span>
        {isHandOffered ? (
          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 text-sm text-fg-secondary">
            <p>
              {t('playtest.openingHand', {
                lands: t('playtest.openingHandLands', { count: landCount }),
                spells: t('playtest.openingHandSpells', { count: hand.length - landCount })
              })}
            </p>
            <div className="flex gap-2">
              <button type="button" className="secondary-button min-h-9 px-4 text-sm" onClick={handleMulligan}>
                {t(isNextMulliganFree ? 'playtest.mulliganFree' : 'playtest.mulligan')}
              </button>
              <button type="button" className="primary-button min-h-9 px-4 text-sm" onClick={handleKeepHand}>
                {t('playtest.keepHand')}
              </button>
            </div>
          </div>
        ) : isPlaying && mana.length > 0 ? (
          <p className="playtest-mana">
            {t('playtest.availableMana')} <strong className="playtest-count">{mana.length}</strong>
            {manaColors.map((color) => (
              <img key={color} src={getSymbolUrl(`{${color}}`)} alt={color} />
            ))}
          </p>
        ) : isPlaying && hand.length > 0 ? (
          <span className="text-xs text-fg-secondary">
            {t(isCoarse ? 'playtest.tapCardHint' : 'playtest.clickCardHint')}
          </span>
        ) : null}
      </div>

      {/* Room above for the card that rises; the room below is the fan's own (components.css). */}
      <div className="playtest-hand-fan flex items-start justify-start min-h-[140px] -mt-3 px-4 pt-8 overflow-x-auto">
        {hand.length === 0 ? (
          <p className="text-sm text-fg-muted py-4">{t('playtest.handEmpty')}</p>
        ) : (
          // Auto margins centre the fan while it fits and leave it scrollable from its first card
          // once it does not.
          <div
            className="flex flex-nowrap items-start mx-auto px-2.5"
            style={{ '--hand-n': hand.length } as CSSProperties}
          >
            {hand.map((playtestCard, index) => (
              <div
                key={playtestCard.playtestId}
                className="playtest-fan-slot"
                data-castable={castable.has(playtestCard) || undefined}
                style={{ '--fan-offset': index - (hand.length - 1) / 2, '--deal': index } as CSSProperties}
                onPointerEnter={zoomOn(playtestCard.card)}
                onPointerMove={zoomOn(playtestCard.card)}
                onPointerLeave={zoomOff}
                onPointerDown={zoomOff}
              >
                <PlaytestHandCard
                  playtestCard={playtestCard}
                  isCastable={castable.has(playtestCard)}
                  isSelected={selectedToBottom.has(playtestCard.playtestId)}
                  isMulliganPhase={isMulliganPhase}
                  onPress={isMulliganPhase ? handleToggleCardSelection : handlePlayCard}
                  onOpenMenu={handleOpenMenu}
                  onShowDetails={setSelectedDetailCard}
                />
              </div>
            ))}
          </div>
        )}
      </div>
      <CardHoverZoom handlerRef={hoverZoomRef} />
    </div>
  );
}

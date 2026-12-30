import { localizedCardName } from '../../utils/cardFaces';
import React, { memo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuEllipsis } from 'react-icons/lu';
import { InfoIcon } from '../icons';
import { usePlaytestContext } from './PlaytestContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { Card } from '../../types/Card';
import { PlaytestCard, PlaytestDragData } from '../../types/Playtest';
import { PLAYTEST_HAND_CARD_SIZE_CLASSES, PLAYTEST_CONTEXT_MENU_EDGE_MARGIN_PX } from '../../constants';
import { isLandCard } from '../../utils/deckStatistics';
import { clampMenuYToViewport } from '../../utils/contextMenuPosition';
import { CardHoverZoom } from '../card/CardHoverZoom';
import type { CardHoverHandler } from '../card/CardGrid';
import { travelName } from '../../utils/travel';
import { availableMana, canCast } from '../../utils/availableMana';
import { getSymbolUrl } from '../../utils/symbolHelper';

const PlaytestHandCard = memo(
  ({
    playtestCard,
    imageUrl,
    isCastable,
    isSelected,
    isMulliganPhase,
    onPlayCard,
    onToggleSelection,
    onContextMenu,
    onShowDetails
  }: {
    playtestCard: PlaytestCard;
    imageUrl: string;
    isCastable: boolean;
    isSelected: boolean;
    isMulliganPhase: boolean;
    onPlayCard: (id: string) => void;
    onToggleSelection: (id: string) => void;
    onContextMenu: (e: React.MouseEvent, id: string) => void;
    onShowDetails: (card: Card) => void;
  }) => {
    const { t } = useTranslation();
    const { playtestId, card } = playtestCard;

    return (
      <div className="group relative" style={{ viewTransitionName: travelName(playtestId) }}>
        <div
          role="button"
          tabIndex={0}
          aria-label={`${localizedCardName(card)}${isCastable ? `, ${t('playtest.castable')}` : ''}`}
          onClick={() => {
            if (isMulliganPhase) {
              onToggleSelection(playtestId);
            } else {
              onPlayCard(playtestId);
            }
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            if (isMulliganPhase) {
              onToggleSelection(playtestId);
            } else {
              onPlayCard(playtestId);
            }
          }}
          draggable={!isMulliganPhase}
          onDragStart={(event) => {
            event.dataTransfer.setData('text/plain', JSON.stringify({ id: playtestId, source: 'hand' }));
            event.dataTransfer.effectAllowed = 'move';
            (event.currentTarget as HTMLElement).style.opacity = '0.4';
          }}
          onDragEnd={(event) => {
            (event.currentTarget as HTMLElement).style.opacity = '1';
          }}
          onContextMenu={(event) => onContextMenu(event, playtestId)}
          className={`relative ${PLAYTEST_HAND_CARD_SIZE_CLASSES} rounded-xl overflow-hidden shadow-lg border bg-slate-900 transition-[transform,border-color] duration-150 select-none cursor-pointer ${isMulliganPhase ? 'hover:border-select' : 'hover:-translate-y-0.5 hover:border-accent'} ${isSelected ? 'border-select ring-2 ring-select/50 scale-95 opacity-80' : 'border-line-strong '}`}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={localizedCardName(card)}
              className="w-full h-full object-cover pointer-events-none"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full p-2 flex flex-col justify-between text-left bg-surface-2">
              <span className="text-xs font-semibold text-white bg-black/50 p-1 rounded leading-tight line-clamp-3 shadow-md">
                {localizedCardName(card)}
              </span>
              <span className="text-xs font-semibold text-fg-secondary capitalize">
                {t(`search.${card.rarity}`, { defaultValue: card.rarity })}
              </span>
            </div>
          )}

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
              onClick={(event) => {
                event.stopPropagation();
                onShowDetails(card);
              }}
              title={t('cardDetails.viewCardDetails')}
              // Seven hands of "View details" and "More actions" told a screen reader nothing.
              aria-label={`${t('cardDetails.viewCardDetails')}: ${localizedCardName(card)}`}
              className="touch-hitarea absolute -top-3 -left-2.5 sm:-top-2.5 sm:-left-2 w-7 h-7 sm:w-5.5 sm:h-5.5 rounded-full flex pointer-coarse:hidden items-center justify-center bg-surface-1 border border-line shadow-lg text-fg-secondary hover:text-accent hover:border-line-strong opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity z-20 text-xs cursor-pointer"
            >
              <InfoIcon />
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onContextMenu(event, playtestId);
              }}
              title={t('common.moreActions')}
              aria-label={`${t('common.moreActions')}: ${localizedCardName(card)}`}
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
    dragOverZone,
    setDragOverZone,
    handleReturnToHand,
    handlePlayCard,
    handleToggleCardSelection,
    setContextMenu,
    isMulliganPhase,
    isHandOffered,
    handleMulligan,
    isNextMulliganFree,
    handleKeepHand,
    selectedToBottom,
    getCardImageUrl,
    setSelectedDetailCard
  } = usePlaytestContext();
  const mana = availableMana(battlefield);
  const manaColors = ['W', 'U', 'B', 'R', 'G', 'C'].filter((color) => mana.some((colors) => colors.includes(color)));
  const isPlaying = !isMulliganPhase && !isHandOffered;
  const castable = new Set(isPlaying ? hand.filter(({ card }) => canCast(card, mana)) : []);
  const landCount = hand.filter(({ card }) => isLandCard(card)).length;

  // The card the mouse rests on opens large beside the pointer, as in the search: a hand
  // card's text cannot be read at its size, and reading it meant playing or opening it.
  const hoverZoomRef = useRef<CardHoverHandler | null>(null);
  const zoomOn = (card: Card) => (event: React.PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const over = event.currentTarget.getBoundingClientRect();
    hoverZoomRef.current?.({ card, x: event.clientX, y: event.clientY, over });
  };
  const zoomOff = () => hoverZoomRef.current?.(null);

  const handleContextMenu = (e: React.MouseEvent, playtestId: string) => {
    e.preventDefault();
    e.stopPropagation();
    zoomOff();
    const y = clampMenuYToViewport(e.clientY, 220, PLAYTEST_CONTEXT_MENU_EDGE_MARGIN_PX);
    setContextMenu({ playtestId, x: e.clientX, y, zone: 'hand' });
  };

  return (
    <div
      className={`playtest-hand shrink-0 rounded-2xl p-3 max-sm:overflow-y-auto transition-colors duration-150 ${
        // The question comes with the whole hand in view: the board above is still empty.
        isHandOffered ? 'playtest-hand-offered' : 'max-sm:max-h-[42%]'
      } ${
        dragOverZone === 'hand'
          ? 'border-2 border-dashed border-success bg-success-soft shadow-lg ring-2 ring-success/40'
          : 'border-[1.5px] border-dashed border-gilt-line/60'
      }`}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        if (dragOverZone !== 'hand') setDragOverZone('hand');
      }}
      onDragLeave={() => setDragOverZone(null)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOverZone(null);
        try {
          const data = JSON.parse(event.dataTransfer.getData('text/plain')) as PlaytestDragData;
          if (data.source === 'battlefield') handleReturnToHand(data.id, 'battlefield');
        } catch {
          // ignoring format errors
        }
      }}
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
            style={{ '--hand-n': hand.length } as React.CSSProperties}
          >
            {hand.map((playtestCard, index) => (
              <div
                key={playtestCard.playtestId}
                className="playtest-fan-slot"
                data-castable={castable.has(playtestCard) || undefined}
                style={{ '--fan-offset': index - (hand.length - 1) / 2, '--deal': index } as React.CSSProperties}
                onPointerEnter={zoomOn(playtestCard.card)}
                onPointerMove={zoomOn(playtestCard.card)}
                onPointerLeave={zoomOff}
                onPointerDown={zoomOff}
              >
                <PlaytestHandCard
                  playtestCard={playtestCard}
                  imageUrl={getCardImageUrl(playtestCard.card)}
                  isCastable={castable.has(playtestCard)}
                  isSelected={selectedToBottom.has(playtestCard.playtestId)}
                  isMulliganPhase={isMulliganPhase}
                  onPlayCard={handlePlayCard}
                  onToggleSelection={handleToggleCardSelection}
                  onContextMenu={handleContextMenu}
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

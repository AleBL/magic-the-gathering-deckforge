import React, { memo, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuEllipsis } from 'react-icons/lu';
import { BanIcon, InfoIcon, PileIcon, SkullIcon, TappedIcon } from '../icons';
import cardBack from '../../assets/card-back.svg';
import { usePlaytestContext } from './PlaytestContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { Card } from '../../types/Card';
import type { CardHoverHandler } from '../card/CardGrid';
import { CardHoverZoom } from '../card/CardHoverZoom';
import { PlaytestCard, PlaytestDragData } from '../../types/Playtest';
import { PLAYTEST_CONTEXT_MENU_EDGE_MARGIN_PX } from '../../constants';
import { clampMenuYToViewport } from '../../utils/contextMenuPosition';
import { travelName } from '../../utils/travel';
import { cardColors, localizedCardName } from '../../utils/cardFaces';

/** A glow in the card's own colors, once, as it reaches the table. */
function Arrival({ card }: { readonly card: Card }) {
  const colors = cardColors(card);
  return (
    <span className="arrival-ring" aria-hidden="true">
      {(colors.length > 0 ? colors : ['C']).map((color) => (
        <span key={color} data-color={color} />
      ))}
    </span>
  );
}

const PlaytestBattlefieldCard = memo(
  ({
    playtestCard,
    imageUrl,
    onTap,
    onContextMenu,
    onShowDetails,
    onReturnToHand,
    onSendToGraveyard,
    onSendToExile,
    onZoom
  }: {
    playtestCard: PlaytestCard;
    imageUrl: string;
    onTap: (id: string) => void;
    onContextMenu: (e: React.MouseEvent, id: string) => void;
    onShowDetails: (card: Card) => void;
    onReturnToHand: (id: string, from: 'battlefield' | 'graveyard') => void;
    onSendToGraveyard: (id: string) => void;
    onSendToExile: (id: string) => void;
    onZoom: CardHoverHandler;
  }) => {
    const { t } = useTranslation();
    const { playtestId, card, isTapped, isFaceDown, counters } = playtestCard;

    return (
      <div
        className="battlefield-cell group relative flex items-center justify-center"
        data-tapped={isTapped || undefined}
        style={{ viewTransitionName: travelName(playtestId) }}
        draggable
        onDragStart={(event) => {
          onZoom(null);
          event.dataTransfer.setData('text/plain', JSON.stringify({ id: playtestId, source: 'battlefield' }));
          event.dataTransfer.effectAllowed = 'move';
          (event.currentTarget as HTMLElement).style.opacity = '0.4';
        }}
        onDragEnd={(event) => {
          (event.currentTarget as HTMLElement).style.opacity = '1';
        }}
      >
        <div className="battlefield-card relative flex items-center justify-center">
          <Arrival card={card} />
          <div
            role="button"
            tabIndex={0}
            aria-label={localizedCardName(card)}
            onClick={() => onTap(playtestId)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onTap(playtestId);
              }
            }}
            onContextMenu={(event) => onContextMenu(event, playtestId)}
            onPointerMove={(event) => {
              if (event.pointerType === 'mouse') onZoom({ card, x: event.clientX, y: event.clientY });
            }}
            onPointerLeave={() => onZoom(null)}
            className={`absolute w-full h-full rounded-[4.75%/3.4%] overflow-hidden shadow-lg border bg-slate-900 cursor-pointer select-none transition duration-300 ${isTapped ? 'border-line-strong rotate-90 scale-90' : 'border-line-strong hover:border-accent/50'}`}
          >
            {isFaceDown ? (
              <img src={cardBack} alt="Card Back" className="w-full h-full object-cover pointer-events-none" />
            ) : imageUrl ? (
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

            {isTapped && (
              // The turn says it; the word is for whoever cannot see the angle. Not an alert.
              <div className="absolute top-1.5 right-1.5 bg-chrome/85 text-on-chrome text-xs font-semibold px-1 rounded">
                {t('playtest.tapped')}
              </div>
            )}
            {counters !== undefined && counters > 0 && (
              <div className="absolute bottom-1.5 right-1.5 bg-surface-3 text-fg text-xs font-semibold w-5 h-5 flex items-center justify-center rounded-full shadow border border-line-strong backdrop-blur-sm">
                {counters}
              </div>
            )}
          </div>
        </div>

        {/* Touch: one corner button for the named menu, details first in it, as on a card in the
            hand; tapping the card still taps it. */}
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onContextMenu(event, playtestId);
          }}
          title={t('common.moreActions')}
          aria-label={`${t('common.moreActions')}: ${localizedCardName(card)}`}
          className="touch-hitarea absolute -top-3 -right-2.5 z-30 hidden pointer-coarse:flex w-7 h-7 rounded-full items-center justify-center bg-surface-1 border border-line shadow-lg text-fg-secondary text-xs cursor-pointer"
        >
          <LuEllipsis />
        </button>

        {/* Mouse: the full toolbar on hover, and on keyboard focus too. */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 pointer-coarse:hidden opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition duration-200 flex items-center gap-1.5 z-30 bg-surface-1/95 border border-line-strong/80 rounded-full px-2 py-1 shadow-2xl backdrop-blur-sm no-active-scale">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onShowDetails(card);
            }}
            title={t('cardDetails.viewCardDetails')}
            className="relative w-6 h-6 rounded-full flex items-center justify-center bg-surface-2 text-accent border border-line-strong hover:bg-surface-3 hover:text-fg transition text-xs cursor-pointer"
          >
            <InfoIcon />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onTap(playtestId);
            }}
            title={t('playtest.tapUntap')}
            className="relative w-6 h-6 rounded-full flex items-center justify-center bg-surface-2 text-warning border border-line-strong hover:bg-warning-fill hover:text-on-warning transition text-xs cursor-pointer"
          >
            <TappedIcon />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onReturnToHand(playtestId, 'battlefield');
            }}
            title={t('playtest.returnToHand')}
            className="relative w-6 h-6 rounded-full flex items-center justify-center bg-surface-2 text-accent border border-line-strong hover:bg-surface-3 hover:text-fg transition text-xs cursor-pointer"
          >
            <PileIcon />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onSendToGraveyard(playtestId);
            }}
            title={t('playtest.sendToGraveyard')}
            className="relative w-6 h-6 rounded-full flex items-center justify-center bg-surface-2 text-danger border border-line-strong hover:bg-danger-fill hover:text-on-danger transition text-xs cursor-pointer"
          >
            <SkullIcon />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onSendToExile(playtestId);
            }}
            title={t('playtest.moveToExile')}
            className="relative w-6 h-6 rounded-full flex items-center justify-center bg-surface-2 text-fg-secondary border border-line-strong hover:bg-surface-3 hover:text-fg transition text-xs cursor-pointer"
          >
            <BanIcon />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onContextMenu(event, playtestId);
            }}
            title={t('common.moreActions')}
            className="relative w-6 h-6 rounded-full flex items-center justify-center bg-surface-2 text-fg-secondary border border-line-strong hover:bg-surface-3 hover:text-fg transition text-xs cursor-pointer"
          >
            <LuEllipsis />
          </button>
        </div>
      </div>
    );
  }
);

PlaytestBattlefieldCard.displayName = 'PlaytestBattlefieldCard';

/** Past this many places a lane takes another row, so its cards stay large enough to tell apart. */
const LANE_ROW_PLACES = 8;
/** A land's row is this share of a spell's in height (`.battlefield-lane-lands`). */
const LAND_ROW_SHARE = 0.65;

/** A turned card takes the place of one and a half. */
const placesOf = (cards: PlaytestCard[]) => cards.reduce((sum, { isTapped }) => sum + (isTapped ? 1.5 : 1), 0);

export function PlaytestBattlefield() {
  const { t } = useTranslation();
  const isCoarse = useMediaQuery('(pointer: coarse)');
  const {
    matArt,
    battlefield,
    turn,
    dragOverZone,
    setDragOverZone,
    handlePlayCard,
    handleToggleTapCard,
    getCardImageUrl,
    setSelectedDetailCard,
    handleReturnToHand,
    handleSendToGraveyard,
    handleSendToExile,
    contextMenu,
    setContextMenu
  } = usePlaytestContext();

  const hoverZoomRef = useRef<CardHoverHandler | null>(null);
  const isMenuOpen = useRef(false);
  isMenuOpen.current = contextMenu !== null;
  const zoom = useCallback<CardHoverHandler>((hover) => hoverZoomRef.current?.(isMenuOpen.current ? null : hover), []);
  // The large card opened over the menu it was called from.

  // As a player lays them: spells above, lands in a row of their own nearer the hand.
  const isLand = ({ card }: PlaytestCard) => /\bLand\b/.test((card.type_line ?? '').split('//')[0]);
  const lanes = [
    { key: 'spells', label: t('playtest.battlefield'), cards: battlefield.filter((entry) => !isLand(entry)) },
    { key: 'lands', label: t('search.land'), cards: battlefield.filter(isLand) }
  ]
    .filter(({ cards }) => cards.length > 0)
    .map((lane) => {
      const places = placesOf(lane.cards);
      return { ...lane, places, rows: Math.ceil(places / LANE_ROW_PLACES) };
    });
  const places = placesOf(battlefield);
  const rowsIn = (key: string) => lanes.find((lane) => lane.key === key)?.rows ?? 0;

  const handleContextMenu = (e: React.MouseEvent, playtestId: string) => {
    e.preventDefault();
    e.stopPropagation();
    zoom(null);
    const y = clampMenuYToViewport(e.clientY, 250, PLAYTEST_CONTEXT_MENU_EDGE_MARGIN_PX);
    setContextMenu({ playtestId, x: e.clientX, y, zone: 'battlefield' });
  };

  return (
    <>
      <div
        style={{ '--mat-art': matArt ? `url(${matArt})` : undefined } as React.CSSProperties}
        className={`battlefield playmat relative flex-1 rounded-2xl p-3 sm:p-4 min-h-[200px] sm:min-h-[240px] lg:min-h-0 lg:overflow-y-auto flex flex-col transition duration-300 ${
          dragOverZone === 'battlefield'
            ? 'border-2 border-dashed border-accent outline-2 outline-focus'
            : 'border-2 border-gilt-line'
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'move';
          if (dragOverZone !== 'battlefield') setDragOverZone('battlefield');
        }}
        onDragLeave={() => setDragOverZone(null)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOverZone(null);
          try {
            const data = JSON.parse(event.dataTransfer.getData('text/plain')) as PlaytestDragData;
            if (data.source === 'hand') handlePlayCard(data.id);
          } catch {
            const playtestId = event.dataTransfer.getData('text/plain');
            if (playtestId) handlePlayCard(playtestId);
          }
        }}
      >
        {/* Each new turn crosses the table on a ribbon; the bar above keeps its number. */}
        {turn > 1 ? (
          <div key={turn} className="turn-ribbon" aria-hidden="true">
            <span>{t('playtest.turnLabel', { turn })}</span>
          </div>
        ) : null}
        <div className="font-display text-[length:calc(1rem*var(--text-k))] tracking-[0.05em] text-accent mb-3 flex items-center justify-between select-none">
          <div className="playmat-label">{t('playtest.battlefield')}</div>
        </div>

        {battlefield.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 pointer-events-none w-full mx-auto">
            <p className="playmat-label text-sm text-fg-secondary font-medium">
              {t('playtest.emptyBattlefieldMessage')}
            </p>
            <p className="playmat-label text-xs text-fg-muted mt-1">
              {t(isCoarse ? 'playtest.tapPlayCardsHint' : 'playtest.playCardsHint')}
            </p>
          </div>
        ) : (
          <div
            className="battlefield-lanes"
            data-lanes={lanes.length}
            data-row={places <= 6 || undefined}
            style={
              {
                '--places': places,
                '--rows': rowsIn('spells') + rowsIn('lands') * LAND_ROW_SHARE,
                '--row-gaps': rowsIn('spells') + rowsIn('lands') - lanes.length
              } as React.CSSProperties
            }
          >
            {lanes.map((lane) => (
              <div
                key={lane.key}
                className={`battlefield-lane battlefield-lane-${lane.key}`}
                role="group"
                aria-label={lane.label}
                style={
                  {
                    '--n': Math.min(lane.key === 'lands' ? 5 : 4, Math.max(3, lane.cards.length)),
                    '--across': Math.ceil(lane.places / lane.rows)
                  } as React.CSSProperties
                }
              >
                {lane.cards.map((playtestCard) => (
                  <PlaytestBattlefieldCard
                    key={playtestCard.playtestId}
                    playtestCard={playtestCard}
                    imageUrl={getCardImageUrl(playtestCard.card)}
                    onTap={handleToggleTapCard}
                    onContextMenu={handleContextMenu}
                    onShowDetails={setSelectedDetailCard}
                    onReturnToHand={handleReturnToHand}
                    onSendToGraveyard={handleSendToGraveyard}
                    onSendToExile={handleSendToExile}
                    onZoom={zoom}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Outside the table, which contains what is fixed inside it. */}
      <CardHoverZoom handlerRef={hoverZoomRef} />
    </>
  );
}

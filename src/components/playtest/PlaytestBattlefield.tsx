import { memo, useCallback, useRef, type CSSProperties, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuEllipsis } from 'react-icons/lu';
import { BanIcon, InfoIcon, PileIcon, SkullIcon, TappedIcon } from '../icons';
import cardBack from '../../assets/card-back.svg';
import { PlaytestCardFace } from './PlaytestCardFace';
import { usePlaytestContext } from './PlaytestContext';
import { dragSource, usePlaytestDrop } from './usePlaytestDrop';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { Card } from '../../types/Card';
import type { CardHoverHandler } from '../card/CardGrid';
import { CardHoverZoom } from '../card/CardHoverZoom';
import { PlaytestCard } from '../../types/Playtest';
import { pressable } from '../../utils/pressable';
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
    onTap,
    onOpenMenu,
    onShowDetails,
    onReturnToHand,
    onSendToGraveyard,
    onSendToExile,
    onZoom
  }: {
    playtestCard: PlaytestCard;
    onTap: (id: string) => void;
    onOpenMenu: (event: MouseEvent, id: string) => void;
    onShowDetails: (card: Card) => void;
    onReturnToHand: (id: string, from: 'battlefield' | 'graveyard') => void;
    onSendToGraveyard: (id: string) => void;
    onSendToExile: (id: string) => void;
    onZoom: CardHoverHandler;
  }) => {
    const { t } = useTranslation();
    const { playtestId, card, isTapped, isFaceDown, counters } = playtestCard;
    const drag = dragSource({ id: playtestId, source: 'battlefield' });
    const tools: [IconType, string, (event: MouseEvent) => void][] = [
      [InfoIcon, t('cardDetails.viewCardDetails'), () => onShowDetails(card)],
      [TappedIcon, t('playtest.tapUntap'), () => onTap(playtestId)],
      [PileIcon, t('playtest.returnToHand'), () => onReturnToHand(playtestId, 'battlefield')],
      [SkullIcon, t('playtest.sendToGraveyard'), () => onSendToGraveyard(playtestId)],
      [BanIcon, t('playtest.moveToExile'), () => onSendToExile(playtestId)],
      [LuEllipsis, t('common.moreActions'), (event) => onOpenMenu(event, playtestId)]
    ];

    return (
      <div
        className="battlefield-cell group relative flex items-center justify-center"
        data-tapped={isTapped || undefined}
        style={{ viewTransitionName: travelName(playtestId) }}
        draggable
        {...drag}
        onDragStart={(event) => {
          onZoom(null);
          drag.onDragStart(event);
        }}
      >
        <div className="battlefield-card relative flex items-center justify-center">
          <Arrival card={card} />
          <div
            {...pressable(() => onTap(playtestId))}
            aria-label={localizedCardName(card)}
            onContextMenu={(event) => onOpenMenu(event, playtestId)}
            onPointerMove={(event) => {
              if (event.pointerType === 'mouse') onZoom({ card, x: event.clientX, y: event.clientY });
            }}
            onPointerLeave={() => onZoom(null)}
            className={`absolute w-full h-full rounded-[4.75%/3.4%] overflow-hidden shadow-lg border bg-slate-900 cursor-pointer select-none transition duration-300 ${isTapped ? 'border-line-strong rotate-90 scale-90' : 'border-line-strong hover:border-accent/50'}`}
          >
            {isFaceDown ? (
              <img src={cardBack} alt="Card Back" className="w-full h-full object-cover pointer-events-none" />
            ) : (
              <PlaytestCardFace card={card} />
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
          onClick={(event) => onOpenMenu(event, playtestId)}
          title={t('common.moreActions')}
          aria-label={`${t('common.moreActions')}: ${localizedCardName(card)}`}
          className="touch-hitarea absolute -top-3 -right-2.5 z-30 hidden pointer-coarse:flex w-7 h-7 rounded-full items-center justify-center bg-surface-1 border border-line shadow-lg text-fg-secondary text-xs cursor-pointer"
        >
          <LuEllipsis />
        </button>

        {/* Mouse: the full toolbar on hover, and on keyboard focus too. */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 pointer-coarse:hidden opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition duration-200 z-30 card-tools card-tools-small">
          {tools.map(([Icon, title, run]) => (
            <button key={title} type="button" onClick={run} title={title}>
              <Icon />
            </button>
          ))}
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
    handlePlayCard,
    handleToggleTapCard,
    setSelectedDetailCard,
    handleReturnToHand,
    handleSendToGraveyard,
    handleSendToExile,
    contextMenu,
    openCardMenu
  } = usePlaytestContext();
  const { isOver, dropProps } = usePlaytestDrop('battlefield', ({ id, source }) => {
    if (source === 'hand') handlePlayCard(id);
  });

  const hoverZoomRef = useRef<CardHoverHandler | null>(null);
  // Read when the mouse moves: without it the large card opened over the menu it was called from.
  const isMenuOpen = useRef(false);
  isMenuOpen.current = contextMenu !== null;
  const zoom = useCallback<CardHoverHandler>((hover) => hoverZoomRef.current?.(isMenuOpen.current ? null : hover), []);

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

  const handleOpenMenu = useCallback(
    (event: MouseEvent, playtestId: string) => {
      zoom(null);
      openCardMenu(event, playtestId, 'battlefield');
    },
    [zoom, openCardMenu]
  );

  return (
    <>
      <div
        style={{ '--mat-art': matArt ? `url(${matArt})` : undefined } as CSSProperties}
        className={`battlefield playmat relative flex-1 rounded-2xl p-3 sm:p-4 min-h-[200px] sm:min-h-[240px] lg:min-h-0 lg:overflow-y-auto flex flex-col transition duration-300 ${
          isOver ? 'border-2 border-dashed border-accent outline-2 outline-focus' : 'border-2 border-gilt-line'
        }`}
        {...dropProps}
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
              } as CSSProperties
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
                  } as CSSProperties
                }
              >
                {lane.cards.map((playtestCard) => (
                  <PlaytestBattlefieldCard
                    key={playtestCard.playtestId}
                    playtestCard={playtestCard}
                    onTap={handleToggleTapCard}
                    onOpenMenu={handleOpenMenu}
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

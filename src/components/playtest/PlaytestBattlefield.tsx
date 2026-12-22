import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { LuBan, LuEllipsis, LuInbox, LuInfo, LuRefreshCw, LuSkull } from 'react-icons/lu';
import cardBack from '../../assets/card-back.svg';
import { usePlaytestContext } from './PlaytestContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { Card } from '../../types/Card';
import { PlaytestCard, PlaytestDragData } from '../../types/Playtest';
import { PLAYTEST_CARD_SIZE_CLASSES, PLAYTEST_CONTEXT_MENU_EDGE_MARGIN_PX } from '../../constants';
import { clampMenuYToViewport } from '../../utils/contextMenuPosition';
import { travelName } from '../../utils/travel';

const PlaytestBattlefieldCard = memo(
  ({
    playtestCard,
    imageUrl,
    onTap,
    onContextMenu,
    onShowDetails,
    onReturnToHand,
    onSendToGraveyard,
    onSendToExile
  }: {
    playtestCard: PlaytestCard;
    imageUrl: string;
    onTap: (id: string) => void;
    onContextMenu: (e: React.MouseEvent, id: string) => void;
    onShowDetails: (card: Card) => void;
    onReturnToHand: (id: string, from: 'battlefield' | 'graveyard') => void;
    onSendToGraveyard: (id: string) => void;
    onSendToExile: (id: string) => void;
  }) => {
    const { t } = useTranslation();
    const { playtestId, card, isTapped, isFaceDown, counters } = playtestCard;

    return (
      <div
        className="group relative transition duration-300 flex items-center justify-center"
        style={{ viewTransitionName: travelName(playtestId) }}
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData('text/plain', JSON.stringify({ id: playtestId, source: 'battlefield' }));
          event.dataTransfer.effectAllowed = 'move';
          (event.currentTarget as HTMLElement).style.opacity = '0.4';
        }}
        onDragEnd={(event) => {
          (event.currentTarget as HTMLElement).style.opacity = '1';
        }}
      >
        <div className={`relative ${PLAYTEST_CARD_SIZE_CLASSES} flex items-center justify-center`}>
          <div
            role="button"
            tabIndex={0}
            aria-label={card.printed_name || card.name}
            onClick={() => onTap(playtestId)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onTap(playtestId);
              }
            }}
            onContextMenu={(event) => onContextMenu(event, playtestId)}
            className={`absolute w-full h-full rounded-xl overflow-hidden shadow-lg border bg-slate-900 cursor-pointer select-none transition duration-300 ${isTapped ? 'border-line-strong rotate-90 scale-90' : 'border-line-strong hover:border-accent/50'}`}
          >
            {isFaceDown ? (
              <img src={cardBack} alt="Card Back" className="w-full h-full object-cover pointer-events-none" />
            ) : imageUrl ? (
              <img
                src={imageUrl}
                alt={card.name}
                className="w-full h-full object-cover pointer-events-none"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full p-2 flex flex-col justify-between text-left bg-surface-2">
                <span className="text-xs font-semibold text-white bg-black/50 p-1 rounded leading-tight line-clamp-3 shadow-md">
                  {card.printed_name || card.name}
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

        {/* Touch: the hand's two corner buttons, details and the named actions menu; tapping the
            card still taps it. The six unlabelled icons sat over the card's name on a phone. */}
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onShowDetails(card);
          }}
          title={t('cardDetails.viewCardDetails')}
          aria-label={`${t('cardDetails.viewCardDetails')}: ${card.printed_name || card.name}`}
          className="touch-hitarea absolute -top-3 -left-2.5 z-30 hidden pointer-coarse:flex w-7 h-7 rounded-full items-center justify-center bg-surface-1 border border-line shadow-lg text-fg-secondary text-xs cursor-pointer"
        >
          <LuInfo />
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onContextMenu(event, playtestId);
          }}
          title={t('common.moreActions')}
          aria-label={`${t('common.moreActions')}: ${card.printed_name || card.name}`}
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
            <LuInfo />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onTap(playtestId);
            }}
            title={t('playtest.tapUntap')}
            className="relative w-6 h-6 rounded-full flex items-center justify-center bg-surface-2 text-warning border border-line-strong hover:bg-warning hover:text-on-warning transition text-xs cursor-pointer"
          >
            <LuRefreshCw />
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
            <LuInbox />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onSendToGraveyard(playtestId);
            }}
            title={t('playtest.sendToGraveyard')}
            className="relative w-6 h-6 rounded-full flex items-center justify-center bg-surface-2 text-danger border border-line-strong hover:bg-danger hover:text-on-danger transition text-xs cursor-pointer"
          >
            <LuSkull />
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
            <LuBan />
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

export function PlaytestBattlefield() {
  const { t } = useTranslation();
  const isCoarse = useMediaQuery('(pointer: coarse)');
  const {
    battlefield,
    dragOverZone,
    setDragOverZone,
    handlePlayCard,
    handleToggleTapCard,
    getCardImageUrl,
    setSelectedDetailCard,
    handleReturnToHand,
    handleSendToGraveyard,
    handleSendToExile,
    setContextMenu
  } = usePlaytestContext();

  const handleContextMenu = (e: React.MouseEvent, playtestId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const y = clampMenuYToViewport(e.clientY, 250, PLAYTEST_CONTEXT_MENU_EDGE_MARGIN_PX);
    setContextMenu({ playtestId, x: e.clientX, y, zone: 'battlefield' });
  };

  return (
    <div
      className={`flex-1 rounded-2xl p-3 sm:p-4 min-h-[200px] sm:min-h-[240px] lg:min-h-0 lg:overflow-y-auto flex flex-col transition duration-300 ${
        dragOverZone === 'battlefield'
          ? 'border-2 border-dashed border-accent/50 bg-accent-soft shadow-lg ring-2 ring-focus'
          : 'border-[1.5px] border-dashed border-gilt/60'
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
      <div className="font-display text-[length:calc(16px*var(--text-k,1))] tracking-[0.05em] text-accent mb-3 flex items-center justify-between select-none">
        <div>{t('playtest.battlefield')}</div>
      </div>

      {battlefield.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 pointer-events-none w-full mx-auto">
          <p className="text-sm text-fg-secondary font-medium">{t('playtest.emptyBattlefieldMessage')}</p>
          <p className="text-xs text-fg-muted mt-1">
            {t(isCoarse ? 'playtest.tapPlayCardsHint' : 'playtest.playCardsHint')}
          </p>
        </div>
      ) : (
        <div className="w-full h-full flex flex-wrap gap-4 items-center justify-center p-2 relative z-10">
          {battlefield.map((playtestCard) => (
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
            />
          ))}
        </div>
      )}
    </div>
  );
}

import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { BanIcon, SkullIcon } from '../icons';
import cardBack from '../../assets/card-back.svg';
import { PlaytestCommandZone } from './PlaytestCommandZone';
import { usePlaytestContext } from './PlaytestContext';
import { usePlaytestDrop, writeDrag } from './usePlaytestDrop';
import { PlaytestDragData } from '../../types/Playtest';
import { PLAYTEST_PILE_SIZE_CLASSES } from '../../constants';
import { getCardImageUrl } from '../../utils/cardImage';
import { pressable } from '../../utils/pressable';
import { travelName } from '../../utils/travel';

const PILE_CLASSES = `playtest-pile group relative ${PLAYTEST_PILE_SIZE_CLASSES} rounded-2xl border-2 flex flex-col items-center justify-center cursor-pointer transition duration-300 select-none`;

function LibraryPile() {
  const { t } = useTranslation();
  const { library, handleDrawCard, handleSendToLibraryPosition, setLibraryContextMenu } = usePlaytestContext();
  const { isOver, dropProps } = usePlaytestDrop('library', ({ id, source }) => {
    if (source === 'hand' || source === 'battlefield') handleSendToLibraryPosition(id, 0, source);
  });
  const top = library.at(0);
  const isTopHidden = top?.isFaceDown !== false;
  const look = !top
    ? 'opacity-30 border-line-strong'
    : isOver
      ? 'border-dashed border-accent/50 bg-accent-soft shadow-lg ring-2 ring-focus scale-105'
      : 'border-line-strong hover:border-accent/50';

  return (
    <div
      {...pressable(handleDrawCard)}
      {...dropProps}
      aria-label={t('playtest.draw')}
      // The table opens with focus here, the first thing a turn does, not on "Lose 1 life".
      data-autofocus
      onContextMenu={(event) => {
        event.preventDefault();
        setLibraryContextMenu({ x: event.clientX, y: event.clientY });
      }}
      className={`playtest-library ${PILE_CLASSES} bg-gray-900 shadow-lg hover:-translate-y-0.5 ${look}`}
      draggable={Boolean(top)}
      onDragStart={(event) => top && writeDrag(event, { id: top.playtestId, source: 'library' })}
    >
      {top ? (
        <>
          <img
            src={isTopHidden ? cardBack : getCardImageUrl(top.card)}
            style={{ viewTransitionName: travelName(top.playtestId) }}
            alt={isTopHidden ? 'MTG Card Back' : top.card.name}
            className="playtest-pile-card absolute inset-1.5 w-[calc(100%-12px)] h-[calc(100%-12px)] object-cover rounded-[10px]"
          />
          <span className="playtest-pile-label absolute bottom-3 text-xs font-semibold text-white bg-slate-950/70 px-2 py-0.5 rounded backdrop-blur-xs group-hover:bg-slate-950/90 transition-colors shadow shadow-black/30">
            {t('playtest.draw')}
          </span>
          <div className="playtest-pile-count absolute -top-2 -right-2 bg-surface-3 text-fg font-semibold text-xs w-5 h-5 rounded-full flex items-center justify-center border border-line shadow z-10">
            {library.length}
          </div>
        </>
      ) : (
        <span className="text-xs font-semibold text-fg-muted">{t('common.empty')}</span>
      )}
    </div>
  );
}

interface FaceUpPileProps {
  zone: 'graveyard' | 'exile';
  icon: IconType;
  look: { over: string; hover: string; icon: string; card: string };
  onDropCard: (dragged: PlaytestDragData) => void;
}

/** The graveyard or the exile: the last card in it, dimmed, and a press to look through it. */
function FaceUpPile({ zone, icon: Icon, look, onDropCard }: FaceUpPileProps) {
  const { t } = useTranslation();
  const { [zone]: cards, setOpenPile } = usePlaytestContext();
  const { isOver, dropProps } = usePlaytestDrop(zone, onDropCard);
  const top = cards.at(0);
  const name = t(`playtest.${zone}`);
  const state = isOver
    ? `border-dashed shadow-lg ring-2 scale-105 ${look.over}`
    : top
      ? `border-line-strong bg-surface-2 hover:-translate-y-0.5 ${look.hover}`
      : 'border-dashed border-gilt-line/55 bg-surface-2';

  return (
    <div
      {...pressable(() => setOpenPile(zone))}
      {...dropProps}
      aria-label={name}
      className={`${PILE_CLASSES} ${state}`}
    >
      {top ? (
        <>
          <img
            src={getCardImageUrl(top.card)}
            style={{ viewTransitionName: travelName(top.playtestId) }}
            alt=""
            className={`playtest-pile-card w-full h-full object-cover rounded-2xl opacity-40 group-hover:opacity-30 transition ${look.card}`}
            loading="lazy"
          />
          <div className="playtest-pile-label absolute inset-0 flex flex-col items-center justify-center text-center p-2">
            <Icon className={`${look.icon} text-lg mb-1 transition-transform`} />
            <span className="text-xs font-semibold text-fg-secondary">{name}</span>
          </div>
          <div className="playtest-pile-count absolute -top-2 -right-2 bg-surface-2 text-fg-secondary font-semibold text-xs w-5 h-5 rounded-full flex items-center justify-center border border-line shadow">
            {cards.length}
          </div>
        </>
      ) : (
        <>
          <Icon className="text-fg-muted text-lg mb-1" />
          <span className="text-xs font-semibold text-fg-muted">{name}</span>
        </>
      )}
    </div>
  );
}

export function PlaytestLibraryGraveyard() {
  const { handleSendToGraveyard, handleDiscardFromHand, handleLibraryToGraveyard, handleSendToExile } =
    usePlaytestContext();

  return (
    <div className="playtest-piles flex flex-row lg:flex-col gap-3 items-center justify-center lg:justify-start p-3 border-[1.5px] border-dashed border-gilt-line/60 rounded-2xl w-full lg:w-28 xl:w-32 shrink-0 lg:min-h-0 lg:overflow-y-auto">
      <PlaytestCommandZone />
      <LibraryPile />
      <FaceUpPile
        zone="graveyard"
        icon={SkullIcon}
        look={{
          over: 'border-danger bg-danger-soft ring-danger/40',
          hover: 'hover:border-danger',
          icon: 'text-danger',
          card: ''
        }}
        onDropCard={({ id, source }) => {
          if (source === 'battlefield') handleSendToGraveyard(id);
          else if (source === 'hand') handleDiscardFromHand(id);
          else if (source === 'library') handleLibraryToGraveyard(id);
        }}
      />
      <FaceUpPile
        zone="exile"
        icon={BanIcon}
        look={{
          over: 'border-line-strong bg-surface-2 ring-focus/30',
          hover: 'hover:border-fg-muted',
          icon: 'text-fg-muted',
          card: 'grayscale'
        }}
        onDropCard={({ id, source }) => handleSendToExile(id, source)}
      />
    </div>
  );
}

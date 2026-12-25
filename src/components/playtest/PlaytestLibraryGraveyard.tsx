import { useTranslation } from 'react-i18next';
import { LuBan, LuSkull } from 'react-icons/lu';
import cardBack from '../../assets/card-back.svg';
import { usePlaytestContext } from './PlaytestContext';
import { PlaytestDragData } from '../../types/Playtest';
import { PLAYTEST_PILE_SIZE_CLASSES } from '../../constants';
import { travelName } from '../../utils/travel';

export function PlaytestLibraryGraveyard() {
  const { t } = useTranslation();
  const {
    library,
    graveyard,
    exile,
    dragOverZone,
    setDragOverZone,
    handleDrawCard,
    handleSendToLibraryPosition,
    setPileExplorerConfig,
    handleSendToGraveyard,
    handleSendToExile,
    handleDiscardFromHand,
    handleLibraryToGraveyard,
    getCardImageUrl,
    setLibraryContextMenu
  } = usePlaytestContext();

  return (
    <div className="playtest-piles flex flex-row lg:flex-col gap-3 items-center justify-center lg:justify-start p-3 border-[1.5px] border-dashed border-gilt/60 rounded-2xl w-full lg:w-28 xl:w-32 shrink-0 lg:min-h-0 lg:overflow-y-auto">
      {/* Library Pile */}
      <div
        role="button"
        tabIndex={0}
        aria-label={t('playtest.draw')}
        // The table opens with focus here, the first thing a turn does, not on "Lose 1 life".
        data-autofocus
        onClick={handleDrawCard}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleDrawCard();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'move';
          if (dragOverZone !== 'library') setDragOverZone('library');
        }}
        onDragLeave={() => setDragOverZone(null)}
        onContextMenu={(e) => {
          e.preventDefault();
          setLibraryContextMenu({ x: e.clientX, y: e.clientY });
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragOverZone(null);
          try {
            const data = JSON.parse(event.dataTransfer.getData('text/plain')) as PlaytestDragData;
            if (data.source === 'hand' || data.source === 'battlefield')
              handleSendToLibraryPosition(data.id, 0, data.source); // Put to top
          } catch {
            // Do nothing for unknown drops
          }
        }}
        className={`playtest-pile playtest-library group relative ${PLAYTEST_PILE_SIZE_CLASSES} rounded-2xl bg-gray-900 border-2 flex flex-col items-center justify-center cursor-pointer shadow-lg hover:-translate-y-0.5 transition duration-300 select-none ${library.length === 0 ? 'opacity-30 border-line-strong ' : dragOverZone === 'library' ? 'border-dashed border-accent/50 bg-accent-soft shadow-lg ring-2 ring-focus scale-105' : 'border-line-strong hover:border-accent/50'}`}
        onAnimationEnd={(event) => {
          // The right half ends last; its end is the whole shuffle's.
          if (event.animationName === 'riffleRight') delete event.currentTarget.dataset.riffle;
        }}
        draggable={library.length > 0}
        onDragStart={(event) => {
          if (library.length === 0) {
            event.preventDefault();
            return;
          }
          event.dataTransfer.setData('text/plain', JSON.stringify({ id: library[0].playtestId, source: 'library' }));
        }}
      >
        {library.length > 0 ? (
          <>
            <img
              src={library[0].isFaceDown !== false ? cardBack : getCardImageUrl(library[0].card)}
              style={{ viewTransitionName: travelName(library[0].playtestId) }}
              alt={library[0].isFaceDown !== false ? 'MTG Card Back' : library[0].card.name}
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

      {/* Graveyard Pile */}
      <div
        role="button"
        tabIndex={0}
        aria-label={t('playtest.graveyard')}
        onClick={() => setPileExplorerConfig({ title: t('playtest.graveyard'), pile: 'graveyard' })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setPileExplorerConfig({ title: t('playtest.graveyard'), pile: 'graveyard' });
          }
        }}
        className={`playtest-pile group relative ${PLAYTEST_PILE_SIZE_CLASSES} rounded-2xl border-2 flex flex-col items-center justify-center transition duration-300 select-none ${
          dragOverZone === 'graveyard'
            ? 'border-dashed border-danger bg-danger-soft shadow-lg ring-2 ring-danger/40 scale-105'
            : graveyard.length > 0
              ? 'border-line-strong hover:border-danger bg-surface-2 hover:-translate-y-0.5 cursor-pointer'
              : 'border-dashed border-gilt/55 bg-surface-2 cursor-pointer'
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'move';
          if (dragOverZone !== 'graveyard') setDragOverZone('graveyard');
        }}
        onDragLeave={() => setDragOverZone(null)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOverZone(null);
          try {
            const data = JSON.parse(event.dataTransfer.getData('text/plain')) as PlaytestDragData;
            if (data.source === 'battlefield') handleSendToGraveyard(data.id);
            else if (data.source === 'hand') handleDiscardFromHand(data.id);
            else if (data.source === 'library') handleLibraryToGraveyard(data.id);
          } catch {
            const playtestId = event.dataTransfer.getData('text/plain');
            if (playtestId) handleSendToGraveyard(playtestId);
          }
        }}
      >
        {graveyard.length > 0 ? (
          <>
            <img
              src={getCardImageUrl(graveyard[0].card)}
              style={{ viewTransitionName: travelName(graveyard[0].playtestId) }}
              alt="Graveyard Top"
              className="playtest-pile-card w-full h-full object-cover rounded-2xl opacity-40 group-hover:opacity-30 transition"
              loading="lazy"
            />
            <div className="playtest-pile-label absolute inset-0 flex flex-col items-center justify-center text-center p-2">
              <LuSkull className="text-danger text-lg mb-1 transition-transform" />
              <span className="text-xs font-semibold text-fg-secondary">{t('playtest.graveyard')}</span>
            </div>
            <div className="playtest-pile-count absolute -top-2 -right-2 bg-surface-2 text-fg-secondary font-semibold text-xs w-5 h-5 rounded-full flex items-center justify-center border border-line shadow">
              {graveyard.length}
            </div>
          </>
        ) : (
          <>
            <LuSkull className="text-fg-muted text-lg mb-1" />
            <span className="text-xs font-semibold text-fg-muted">{t('playtest.graveyard')}</span>
          </>
        )}
      </div>
      {/* Exile Pile */}
      <div
        role="button"
        tabIndex={0}
        aria-label={t('playtest.exile')}
        onClick={() => setPileExplorerConfig({ title: t('playtest.exile'), pile: 'exile' })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setPileExplorerConfig({ title: t('playtest.exile'), pile: 'exile' });
          }
        }}
        className={`playtest-pile group relative ${PLAYTEST_PILE_SIZE_CLASSES} rounded-2xl border-2 flex flex-col items-center justify-center transition duration-300 select-none ${
          dragOverZone === 'exile'
            ? 'border-dashed border-line-strong bg-surface-2 shadow-lg ring-2 ring-focus/30 scale-105'
            : exile.length > 0
              ? 'border-line-strong hover:border-fg-muted bg-surface-2 hover:-translate-y-0.5 cursor-pointer'
              : 'border-dashed border-gilt/55 bg-surface-2 cursor-pointer'
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'move';
          if (dragOverZone !== 'exile') setDragOverZone('exile');
        }}
        onDragLeave={() => setDragOverZone(null)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOverZone(null);
          try {
            const data = JSON.parse(event.dataTransfer.getData('text/plain')) as PlaytestDragData;
            handleSendToExile(data.id, data.source);
          } catch {
            const playtestId = event.dataTransfer.getData('text/plain');
            if (playtestId) handleSendToExile(playtestId);
          }
        }}
      >
        {exile.length > 0 ? (
          <>
            <img
              src={getCardImageUrl(exile[0].card)}
              style={{ viewTransitionName: travelName(exile[0].playtestId) }}
              alt="Exile Top"
              className="playtest-pile-card w-full h-full object-cover rounded-2xl opacity-40 group-hover:opacity-30 transition grayscale"
              loading="lazy"
            />
            <div className="playtest-pile-label absolute inset-0 flex flex-col items-center justify-center text-center p-2">
              <LuBan className="text-fg-muted text-lg mb-1 transition-transform" />
              <span className="text-xs font-semibold text-fg-secondary">{t('playtest.exile')}</span>
            </div>
            <div className="playtest-pile-count absolute -top-2 -right-2 bg-surface-2 text-fg-secondary font-semibold text-xs w-5 h-5 rounded-full flex items-center justify-center border border-line shadow">
              {exile.length}
            </div>
          </>
        ) : (
          <>
            <LuBan className="text-fg-muted text-lg mb-1" />
            <span className="text-xs font-semibold text-fg-muted">{t('playtest.exile')}</span>
          </>
        )}
      </div>
    </div>
  );
}

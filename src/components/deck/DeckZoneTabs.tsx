import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPencil } from 'react-icons/lu';
import { DeckZone } from '../../types/enums';
import { handleTabListKeyDown } from '../../utils/tabList';
import { useSlidingMark } from '../../hooks/useSlidingMark';

interface DeckZoneTabsProps {
  mainCount: number;
  sideCount: number;
  maybeCount: number;
  tokensCount: number;
  activeZone: DeckZone;
  onZoneChange: (zone: DeckZone) => void;
  onUpdateCardZone?: (cardId: string, zone: 'main' | 'sideboard' | 'maybeboard') => void;
  /** The editor's notes, as the row's last tab; while they are open no zone is. */
  notes?: { isOpen: boolean; onOpen: () => void };
  /** A saved deck only reads its zones, so an empty one has nothing to offer; the editor drops cards there. */
  hideEmpty?: boolean;
  /** Prefix for the tab ids; the panel below is labelled by the selected tab. */
  idPrefix: string;
  /** Id of the panel the tabs control. */
  panelId: string;
}

type DropZone = 'main' | 'sideboard' | 'maybeboard';

export const zoneTabId = (idPrefix: string, zone: DeckZone) => `${idPrefix}-zone-${zone}`;
export const notesTabId = (idPrefix: string) => `${idPrefix}-zone-notes`;

function DeckZoneTabs({
  mainCount,
  sideCount,
  maybeCount,
  tokensCount,
  activeZone,
  onZoneChange,
  onUpdateCardZone,
  notes,
  hideEmpty = false,
  idPrefix,
  panelId
}: DeckZoneTabsProps) {
  const { t } = useTranslation();
  const [dragOverZone, setDragOverZone] = useState<string | null>(null);

  const { rootRef, mark } = useSlidingMark(
    '[aria-selected="true"]',
    notes?.isOpen ? 'notes' : activeZone,
    `${mainCount}|${sideCount}|${maybeCount}|${tokensCount}`
  );
  const isShown = (zone: DeckZone, count: number) => !hideEmpty || count > 0 || activeZone === zone;
  const isOpen = (zone: DeckZone) => !notes?.isOpen && activeZone === zone;

  const tabClass = (zone: DeckZone) => {
    const isActive = isOpen(zone);
    const isDragTarget = dragOverZone === zone;

    return [
      // A real target on touch, where the row scrolls sideways instead of wrapping.
      // Binder dividers: the open zone takes the panel's colour (components.css).
      'zone-divider',
      isActive ? 'zone-divider-active' : '',
      isDragTarget
        ? 'ring-2 ring-focus ring-offset-1 ring-offset-surface-1 bg-accent-soft text-accent font-semibold scale-105 shadow-lg'
        : ''
    ].join(' ');
  };

  const handleDragOver = (e: React.DragEvent<HTMLButtonElement>, zone: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverZone !== zone) {
      setDragOverZone(zone);
    }
  };

  const handleDragLeave = () => {
    setDragOverZone(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLButtonElement>, zone: DropZone) => {
    e.preventDefault();
    setDragOverZone(null);
    const cardId = e.dataTransfer.getData('text/plain');
    if (cardId && onUpdateCardZone) {
      onUpdateCardZone(cardId, zone);
    }
  };

  const tabProps = (zone: DeckZone) => ({
    type: 'button' as const,
    role: 'tab',
    id: zoneTabId(idPrefix, zone),
    'aria-selected': isOpen(zone),
    'aria-controls': panelId,
    tabIndex: isOpen(zone) ? 0 : -1,
    onClick: () => onZoneChange(zone),
    onKeyDown: handleTabListKeyDown,
    className: tabClass(zone)
  });

  const dropProps = (zone: DropZone) => ({
    onDragOver: (e: React.DragEvent<HTMLButtonElement>) => handleDragOver(e, zone),
    onDragLeave: handleDragLeave,
    onDrop: (e: React.DragEvent<HTMLButtonElement>) => handleDrop(e, zone)
  });

  const dropOutline = (zone: DropZone, border: string) =>
    dragOverZone === zone ? (
      <span className={`absolute inset-0 rounded-t-xl border-2 border-dashed ${border} pointer-events-none`} />
    ) : null;

  return (
    // One row that scrolls sideways on a phone; wrapped into two it pushed the list down.
    <div
      ref={rootRef}
      role="tablist"
      aria-label={t('deck.zonesLabel')}
      className="zone-tabs-scroller sliding-tabs flex flex-nowrap items-end overflow-x-auto scrollbar-hide gap-1 select-none"
    >
      {mark ? <span aria-hidden="true" className="zone-divider-mark" style={mark} /> : null}
      <button {...tabProps('main')} {...dropProps('main')}>
        {dropOutline('main', 'border-accent/50')}
        {t('strategy.mainDeck')}
        <span className="zone-divider-count">{mainCount}</span>
      </button>
      {isShown('sideboard', sideCount) ? (
        <button {...tabProps('sideboard')} {...dropProps('sideboard')}>
          {dropOutline('sideboard', 'border-accent/50')}
          {t('strategy.sideboard')}
          <span className="zone-divider-count">{sideCount}</span>
        </button>
      ) : null}
      {isShown('maybeboard', maybeCount) ? (
        <button {...tabProps('maybeboard')} {...dropProps('maybeboard')}>
          {dropOutline('maybeboard', 'border-warning')}
          {t('strategy.maybeboard')}
          <span className="zone-divider-count">{maybeCount}</span>
        </button>
      ) : null}
      <button {...tabProps('tokens')}>
        {t('tokens.tokensTab')}
        {/* None may only mean they were not looked up yet: "0" would be a guess. */}
        {tokensCount === 0 ? null : <span className="zone-divider-count">{tokensCount}</span>}
      </button>
      {notes ? (
        <button
          type="button"
          role="tab"
          id={notesTabId(idPrefix)}
          aria-selected={notes.isOpen}
          aria-controls={panelId}
          tabIndex={notes.isOpen ? 0 : -1}
          onClick={notes.onOpen}
          onKeyDown={handleTabListKeyDown}
          className={`zone-divider ${notes.isOpen ? 'zone-divider-active' : ''}`}
        >
          <LuPencil aria-hidden="true" /> {t('deck.tabNotes')}
        </button>
      ) : null}
    </div>
  );
}

export default DeckZoneTabs;

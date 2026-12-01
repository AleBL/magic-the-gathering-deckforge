import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DeckZone } from '../../types/enums';
import { handleTabListKeyDown } from '../../utils/tabList';

interface DeckZoneTabsProps {
  mainCount: number;
  sideCount: number;
  maybeCount: number;
  tokensCount: number;
  activeZone: DeckZone;
  onZoneChange: (zone: DeckZone) => void;
  onUpdateCardZone?: (cardId: string, zone: 'main' | 'sideboard' | 'maybeboard') => void;
  /** Prefix for the tab ids; the panel below is labelled by the selected tab. */
  idPrefix: string;
  /** Id of the panel the tabs control. */
  panelId: string;
}

type DropZone = 'main' | 'sideboard' | 'maybeboard';

export const zoneTabId = (idPrefix: string, zone: DeckZone) => `${idPrefix}-zone-${zone}`;

function DeckZoneTabs({
  mainCount,
  sideCount,
  maybeCount,
  tokensCount,
  activeZone,
  onZoneChange,
  onUpdateCardZone,
  idPrefix,
  panelId
}: DeckZoneTabsProps) {
  const { t } = useTranslation();
  const [dragOverZone, setDragOverZone] = useState<string | null>(null);

  const tabClass = (zone: string) => {
    const isActive = activeZone === zone;
    const isDragTarget = dragOverZone === zone;

    return [
      // A real target on touch, where the row scrolls sideways instead of wrapping.
      'shrink-0 whitespace-nowrap min-h-11 sm:min-h-0 px-3 py-1.5 rounded-t-lg transition text-xs font-semibold relative',
      isActive
        ? 'bg-primary text-on-primary font-semibold shadow-sm'
        : 'bg-transparent text-fg-muted hover:text-fg-secondary',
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
    'aria-selected': activeZone === zone,
    'aria-controls': panelId,
    tabIndex: activeZone === zone ? 0 : -1,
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
      <span className={`absolute inset-0 rounded-t-lg border-2 border-dashed ${border} pointer-events-none`} />
    ) : null;

  return (
    // One row that scrolls sideways on a phone; wrapped into two it pushed the list down.
    <div
      role="tablist"
      aria-label={t('deck.zonesLabel')}
      className="flex flex-nowrap sm:flex-wrap overflow-x-auto sm:overflow-visible scrollbar-hide text-xs font-semibold gap-1.5 select-none"
    >
      <button {...tabProps('main')} {...dropProps('main')}>
        {dropOutline('main', 'border-accent/50')}
        {t('strategy.mainDeck')} ({mainCount})
      </button>
      <button {...tabProps('sideboard')} {...dropProps('sideboard')}>
        {dropOutline('sideboard', 'border-accent/50')}
        {t('strategy.sideboard')} ({sideCount})
      </button>
      <button {...tabProps('maybeboard')} {...dropProps('maybeboard')}>
        {dropOutline('maybeboard', 'border-warning')}
        {t('strategy.maybeboard')} ({maybeCount})
      </button>
      <button {...tabProps('tokens')}>
        {t('tokens.tokensTab')} ({tokensCount})
      </button>
    </div>
  );
}

export default DeckZoneTabs;

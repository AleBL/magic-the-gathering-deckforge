import { useTranslation } from 'react-i18next';
import { LuChartColumn, LuLayers, LuPencil } from 'react-icons/lu';
import { handleTabListKeyDown } from '../../utils/tabList';

export type DeckPreviewNoteTab = 'cards' | 'stats' | 'notes';

interface DeckPreviewNoteTabsProps {
  /** The tab whose content is on screen. */
  readonly activeNoteTab: DeckPreviewNoteTab;
  /** Prefix for the tab ids; the panel below is labelled by the selected tab. */
  readonly idPrefix: string;
  readonly panelId: string;
  readonly onSelectCardsTab: () => void;
  readonly onSelectStatsTab: () => void;
  readonly onSelectNotesTab: () => void;
}

export const noteTabId = (idPrefix: string, tab: DeckPreviewNoteTab) => `${idPrefix}-tab-${tab}`;

/** The cards / analysis / notes tab bar above a saved deck's content; the editor has its own row. */
export function DeckPreviewNoteTabs({
  activeNoteTab,
  idPrefix,
  panelId,
  onSelectCardsTab,
  onSelectStatsTab,
  onSelectNotesTab
}: DeckPreviewNoteTabsProps) {
  const { t } = useTranslation();

  const tabProps = (tab: DeckPreviewNoteTab, onSelect: () => void) => ({
    type: 'button' as const,
    role: 'tab',
    id: noteTabId(idPrefix, tab),
    'aria-selected': activeNoteTab === tab,
    'aria-controls': panelId,
    tabIndex: activeNoteTab === tab ? 0 : -1,
    onClick: onSelect,
    onKeyDown: handleTabListKeyDown,
    className: `deck-content-tab ${activeNoteTab === tab ? 'deck-content-tab-active' : ''}`
  });

  return (
    <div className="deck-content-tab-bar">
      <div role="tablist" aria-label={t('deck.sectionsLabel')} className="flex gap-1.5">
        <button {...tabProps('cards', onSelectCardsTab)}>
          <LuLayers className="text-sm" aria-hidden="true" /> {t('deck.tabCards')}
        </button>
        <button {...tabProps('stats', onSelectStatsTab)}>
          <LuChartColumn className="text-sm" aria-hidden="true" /> {t('deck.tabAnalysis')}
        </button>
        <button {...tabProps('notes', onSelectNotesTab)}>
          <LuPencil className="text-sm" aria-hidden="true" /> {t('deck.tabNotes')}
        </button>
      </div>
    </div>
  );
}

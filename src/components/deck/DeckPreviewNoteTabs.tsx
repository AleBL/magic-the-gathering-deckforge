import { useTranslation } from 'react-i18next';
import { LuChartColumn, LuLayers, LuPencil } from 'react-icons/lu';
import { handleTabListKeyDown } from '../../utils/tabList';

export type DeckPreviewNoteTab = 'cards' | 'stats' | 'notes';

interface DeckPreviewNoteTabsProps {
  /** The tab whose content is on screen. */
  readonly activeNoteTab: DeckPreviewNoteTab;
  /**
   * Set in the two-pane editor, where Analysis opens in a window instead of below. It is then
   * a button that says so, not a tab: a tab that opens a dialog announces the wrong thing.
   */
  readonly statsOpensDialog: boolean;
  /** Prefix for the tab ids; the panel below is labelled by the selected tab. */
  readonly idPrefix: string;
  readonly panelId: string;
  readonly onSelectCardsTab: () => void;
  readonly onSelectStatsTab: () => void;
  readonly onSelectNotesTab: () => void;
}

export const noteTabId = (idPrefix: string, tab: DeckPreviewNoteTab) => `${idPrefix}-tab-${tab}`;

/** The cards / analysis / notes tab bar above a deck's content. */
export function DeckPreviewNoteTabs({
  activeNoteTab,
  statsOpensDialog,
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

  const analysisLabel = (
    <>
      <LuChartColumn className="text-sm" aria-hidden="true" /> {t('deck.tabAnalysis')}
    </>
  );

  return (
    <div className="deck-content-tab-bar">
      <div role="tablist" aria-label={t('deck.sectionsLabel')} className="flex gap-4">
        <button {...tabProps('cards', onSelectCardsTab)}>
          <LuLayers className="text-sm" aria-hidden="true" /> {t('deck.tabCards')}
        </button>
        {statsOpensDialog ? null : <button {...tabProps('stats', onSelectStatsTab)}>{analysisLabel}</button>}
        <button {...tabProps('notes', onSelectNotesTab)}>
          <LuPencil className="text-sm" aria-hidden="true" /> {t('deck.tabNotes')}
        </button>
      </div>
      {statsOpensDialog ? (
        <button type="button" aria-haspopup="dialog" onClick={onSelectStatsTab} className="deck-content-tab">
          {analysisLabel}
        </button>
      ) : null}
    </div>
  );
}

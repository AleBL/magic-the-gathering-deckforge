import { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPencil } from 'react-icons/lu';
import { CurveIcon, PileIcon } from '../icons';
import { handleTabListKeyDown } from '../../utils/tabList';
import { useSlidingMark } from '../../hooks/useSlidingMark';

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
  /** Where the zones' tabs land, at the end of this row. */
  readonly zoneSlotRef?: Ref<HTMLDivElement>;
}

export const noteTabId = (idPrefix: string, tab: DeckPreviewNoteTab) => `${idPrefix}-tab-${tab}`;

/** The cards / analysis / notes tab bar above a saved deck's content; the editor has its own row. */
export function DeckPreviewNoteTabs({
  activeNoteTab,
  idPrefix,
  panelId,
  onSelectCardsTab,
  onSelectStatsTab,
  onSelectNotesTab,
  zoneSlotRef
}: DeckPreviewNoteTabsProps) {
  const { t } = useTranslation();
  const { rootRef, mark } = useSlidingMark('[aria-selected="true"]', activeNoteTab);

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
      <div className="deck-content-tab-row">
        <div
          ref={rootRef}
          role="tablist"
          aria-label={t('deck.sectionsLabel')}
          className="deck-content-tab-list sliding-tabs"
        >
          {mark ? <span aria-hidden="true" className="deck-content-tab-mark" style={mark} /> : null}
          <button {...tabProps('cards', onSelectCardsTab)}>
            <PileIcon className="text-sm" aria-hidden="true" /> {t('deck.tabCards')}
          </button>
          <button {...tabProps('stats', onSelectStatsTab)}>
            <CurveIcon className="text-sm" aria-hidden="true" /> {t('deck.tabAnalysis')}
          </button>
          <button {...tabProps('notes', onSelectNotesTab)}>
            <LuPencil className="text-sm" aria-hidden="true" /> {t('deck.tabNotes')}
          </button>
        </div>
        <div ref={zoneSlotRef} className="deck-zone-slot" />
      </div>
    </div>
  );
}

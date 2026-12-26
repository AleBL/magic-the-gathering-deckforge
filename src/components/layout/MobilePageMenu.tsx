import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuMenu, LuPlus } from 'react-icons/lu';
import {
  CopyIcon,
  CopyPlusIcon,
  D20Icon,
  ExportIcon,
  GrimoireIcon,
  ImportIcon,
  PencilIcon,
  PortraitIcon,
  PrinterIcon,
  SaveIcon,
  ScalesIcon,
  ScrollIcon,
  SwordsIcon,
  TagIcon,
  WandIcon
} from '../icons';
import { PendingAction, useDeckStore } from '../../store/useDeckStore';
import { dispatchPendingAction, usePendingAction } from '../../hooks/usePendingAction';
import BottomSheet from '../ui/BottomSheet';
import { AppTab } from '../../types';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';

interface MobilePageMenuProps {
  activeTab: AppTab;
}

type PageMenuGroup = 'deck' | 'use' | 'library';

interface PageMenuItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  /** A page action, run by the screen that owns it; or `run` for one that is not the page's. */
  action?: PendingAction;
  run?: () => void;
  group: PageMenuGroup;
  disabled?: boolean;
}

// Eleven actions in one undivided list read as eleven equal choices. Grouped, the sheet says
// which act on the open deck, which take it somewhere, and which reach the rest of the library.
const GROUPS: ReadonlyArray<{ id: PageMenuGroup; labelKey: string }> = [
  { id: 'deck', labelKey: 'deck.menuThisDeck' },
  { id: 'use', labelKey: 'deck.menuPlayShare' },
  { id: 'library', labelKey: 'deck.menuLibrary' }
];

/**
 * Mobile-only (< sm) page-actions menu in the navbar. Opens a bottom sheet with
 * the current page's actions. Below `sm` this menu REPLACES the on-screen
 * toolbars (search filter row, DeckActionBar) — they are
 * hidden at the same breakpoint that shows this button, so every action they
 * offer must exist here. Actions are dispatched through the store's
 * pendingAction channel — the same mechanism keyboard shortcuts use — so the
 * owning component executes them with its full context.
 */
function MobilePageMenu({ activeTab }: MobilePageMenuProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  usePendingAction({ 'open-page-menu': () => setIsOpen(true) });
  const currentDeckLength = useDeckStore((state) => state.currentDeck.length);
  const editingDeck = useDeckStore((state) => state.editingDeck);
  const selectedDeckSummary = useDeckStore((state) => state.selectedDeckSummary);
  const savedDeckCount = useDeckStore((state) => state.savedDeckCount);

  const hasDeckCards = currentDeckLength > 0;
  const isEditing = editingDeck.deckId !== null;

  // The on-screen toolbar (DeckActionBar) is hidden
  // below `sm`, so every action it offers must be reachable from here. Items
  // mirror the deck screen's three states: viewing a saved deck, editing a
  // deck, or building the temporary deck. The search tab has no item list of
  // its own — see handleButtonClick below.
  let items: PageMenuItem[];
  if (selectedDeckSummary) {
    const hasSelectedCards = selectedDeckSummary.cardCount > 0;
    items = [
      { key: 'edit', label: t('common.edit'), icon: <PencilIcon />, action: 'edit-selected-deck', group: 'deck' },
      { key: 'history', label: t('deck.versionHistory'), icon: <ScrollIcon />, action: 'open-history', group: 'deck' },
      { key: 'cover', label: t('deck.setCover'), icon: <PortraitIcon />, action: 'cover-selected-deck', group: 'deck' },
      { key: 'tags', label: t('deckTags.edit'), icon: <TagIcon />, action: 'tag-selected-deck', group: 'deck' },
      {
        key: 'duplicate',
        label: t('deck.duplicateDeck'),
        icon: <CopyPlusIcon />,
        action: 'duplicate-selected-deck',
        group: 'deck'
      },
      {
        key: 'compare',
        label: t('deckCompare.compareWith'),
        icon: <ScalesIcon />,
        action: 'compare-selected-deck',
        group: 'deck',
        disabled: savedDeckCount < 2
      },
      {
        key: 'playtest',
        label: t('playtest.playtest'),
        icon: <D20Icon />,
        action: 'playtest-deck',
        group: 'use',
        disabled: !hasSelectedCards
      },
      {
        key: 'print',
        label: t('print.printProxies'),
        icon: <PrinterIcon />,
        action: 'print-proxies',
        group: 'use',
        disabled: !hasSelectedCards
      },
      {
        key: 'export',
        label: t('deck.export'),
        icon: <ExportIcon />,
        action: 'export-deck',
        group: 'use',
        disabled: !hasSelectedCards
      },
      {
        key: 'saved',
        label: t('deck.savedDecks'),
        icon: <GrimoireIcon />,
        action: 'show-saved-decks',
        group: 'library'
      }
    ];
  } else {
    items = [
      // Autosave: the deck being edited is already saved, so the menu offers leaving the
      // editor, a version for the history and a copy, not Save, Save as new and Clear.
      ...(isEditing
        ? ([
            { key: 'done', label: t('deck.finishEditing'), icon: <LuCheck />, action: 'finish-editing', group: 'deck' },
            { key: 'version', label: t('deck.saveVersion'), icon: <SaveIcon />, action: 'save-deck', group: 'deck' },
            {
              key: 'history',
              label: t('deck.versionHistory'),
              icon: <ScrollIcon />,
              action: 'open-history',
              group: 'deck'
            },
            {
              key: 'duplicate',
              label: t('deck.duplicateDeck'),
              icon: <CopyIcon />,
              action: 'save-deck-as-new',
              group: 'deck',
              disabled: !hasDeckCards
            },
            {
              key: 'suggestions',
              label: t('common.suggestions'),
              icon: <WandIcon />,
              action: 'open-suggestions',
              group: 'deck',
              disabled: !hasDeckCards
            }
          ] satisfies PageMenuItem[])
        : ([
            { key: 'new-deck', label: t('deck.newDeck'), icon: <LuPlus />, action: 'new-deck', group: 'deck' }
          ] satisfies PageMenuItem[])),
      {
        key: 'playtest',
        label: t('playtest.playtest'),
        icon: <D20Icon />,
        action: 'playtest-deck',
        group: 'use',
        disabled: !hasDeckCards
      },
      {
        key: 'print',
        label: t('print.printProxies'),
        icon: <PrinterIcon />,
        action: 'print-proxies',
        group: 'use',
        disabled: !hasDeckCards
      },
      {
        key: 'export',
        label: t('deck.export'),
        icon: <ExportIcon />,
        action: 'export-deck',
        group: 'use',
        disabled: !hasDeckCards
      },
      {
        key: 'saved',
        label: t('deck.savedDecks'),
        icon: <GrimoireIcon />,
        action: 'show-saved-decks',
        group: 'library'
      },
      // Importing assembles new decks, so it waits until the editor is closed, as on the desktop
      // toolbar.
      ...(isEditing
        ? []
        : ([
            {
              key: 'import-text',
              label: t('deck.importTextList'),
              icon: <ImportIcon />,
              action: 'import-deck-text',
              group: 'library'
            },
            {
              key: 'import-file',
              label: t('deck.importDeck'),
              icon: <ImportIcon />,
              action: 'import-deck-file',
              group: 'library'
            },
            {
              key: 'export-all',
              label: t('deck.exportAllDecks'),
              icon: <ExportIcon />,
              action: 'export-all-decks',
              group: 'library',
              disabled: savedDeckCount === 0
            }
          ] satisfies PageMenuItem[]))
    ];
  }

  // The life counter, the one tool for the table, a tap from the deck on a phone: it used to be
  // three taps away inside the settings.
  items = [
    ...items,
    {
      key: 'life-counter',
      label: t('lifeCounter.title'),
      icon: <SwordsIcon />,
      run: () => emitAppEvent(APP_EVENTS.openLifeCounter),
      group: 'use'
    }
  ];

  const handleItemClick = (item: PageMenuItem) => {
    setIsOpen(false);
    if (item.run) item.run();
    else if (item.action) dispatchPendingAction(item.action);
  };

  // Only the deck tab has page actions. Search already shows its filters button next to
  // the search field, and the collection keeps its own toolbar; a second filters button
  // in the header only duplicated the first.
  if (activeTab !== 'deck') return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="sm:hidden flex items-center justify-center w-11 h-11 rounded-lg text-on-chrome hover:bg-on-chrome/10 active:scale-[0.98] transition-colors duration-150 cursor-pointer"
        aria-label={t('common.pageMenu')}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <LuMenu className="text-base" />
      </button>

      <BottomSheet isOpen={isOpen} onClose={() => setIsOpen(false)} labelledBy="page-menu-title">
        <h3 id="page-menu-title" className="text-xs font-semibold text-fg-muted mb-3">
          {t('common.pageMenu')}: {t('common.decksTab')}
        </h3>
        <div className="flex flex-col gap-3 pb-2">
          {GROUPS.map((group) => {
            const groupItems = items.filter((item) => item.group === group.id);
            if (groupItems.length === 0) return null;
            const headingId = `page-menu-${group.id}`;
            return (
              <div key={group.id} role="group" aria-labelledby={headingId} className="flex flex-col gap-1">
                <h4 id={headingId} className="px-3 text-xs font-semibold text-fg-muted">
                  {t(group.labelKey)}
                </h4>
                {groupItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    disabled={item.disabled}
                    onClick={() => handleItemClick(item)}
                    className="page-menu-item flex items-center gap-3 w-full min-h-11 px-3 py-2.5 rounded-xl text-left text-sm font-semibold text-fg hover:bg-surface-2 active:scale-[0.99] transition duration-150 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <span className="text-fg-muted shrink-0 w-6 flex justify-center" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </BottomSheet>
    </>
  );
}

export default MobilePageMenu;

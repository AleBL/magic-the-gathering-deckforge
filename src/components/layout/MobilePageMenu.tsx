import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuCheck, LuEllipsis, LuPlus } from 'react-icons/lu';
import {
  CopyIcon,
  CopyPlusIcon,
  D20Icon,
  ExportIcon,
  GrimoireIcon,
  ImportIcon,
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

interface PageMenuItem {
  label: string;
  icon: IconType;
  run: () => void;
  disabled?: boolean;
}

/**
 * Mobile-only (< sm) page-actions menu: a bottom sheet with the current page's actions. Below `sm`
 * it REPLACES the on-screen toolbars (search filter row, DeckActionBar), so every action they
 * offer must exist here, or on an open deck's own bar (DeckPhoneActions). That bar's "More" opens
 * the sheet too, so the navbar's button leaves while it is on screen: two buttons for one list
 * read as two menus. Actions are dispatched through the store's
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
  const hasDeckBar = selectedDeckSummary !== null && !isEditing;

  // Only the deck tab has page actions. Search already shows its filters button next to
  // the search field, and the collection keeps its own toolbar; a second filters button
  // in the header only duplicated the first.
  if (activeTab !== 'deck') return null;
  // The deck list has New and Import on the page: the menu only repeated them.
  if (!selectedDeckSummary && !isEditing && !hasDeckCards) return null;

  const ask = (action: PendingAction, icon: IconType, label: string, disabled = false): PageMenuItem => ({
    label,
    icon,
    disabled,
    run: () => dispatchPendingAction(action)
  });
  const hasCards = selectedDeckSummary ? selectedDeckSummary.cardCount > 0 : hasDeckCards;
  const history = ask('open-history', ScrollIcon, t('deck.versionHistory'));

  let deckItems: PageMenuItem[] = [];
  if (selectedDeckSummary) {
    deckItems = [
      history,
      ask('cover-selected-deck', PortraitIcon, t('deck.setCover')),
      ask('tag-selected-deck', TagIcon, t('deckTags.edit')),
      ask('duplicate-selected-deck', CopyPlusIcon, t('deck.duplicateDeck')),
      ask('compare-selected-deck', ScalesIcon, t('deckCompare.compareWith'), savedDeckCount < 2)
    ];
  } else if (isEditing) {
    // Autosave: the deck being edited is already saved, so the menu offers leaving the
    // editor, a version for the history and a copy, not Save, Save as new and Clear.
    deckItems = [
      ask('finish-editing', LuCheck, t('deck.finishEditing')),
      ask('save-deck', SaveIcon, t('deck.saveVersion')),
      history,
      ask('save-deck-as-new', CopyIcon, t('deck.duplicateDeck'), !hasCards),
      ask('open-suggestions', WandIcon, t('common.suggestions'), !hasCards)
    ];
  }

  const useItems = [
    // An open deck's own bar already has the playtest.
    ...(selectedDeckSummary ? [] : [ask('playtest-deck', D20Icon, t('playtest.playtest'), !hasCards)]),
    ask('print-proxies', PrinterIcon, t('print.printProxies'), !hasCards),
    ask('export-deck', ExportIcon, t('deck.export'), !hasCards),
    // A tap from the deck on a phone: it used to be three taps away inside the settings.
    { label: t('lifeCounter.title'), icon: SwordsIcon, run: () => emitAppEvent(APP_EVENTS.openLifeCounter) }
  ];

  const savedDecks = ask('show-saved-decks', GrimoireIcon, t('deck.savedDecks'));
  let libraryItems: PageMenuItem[] = [];
  if (!selectedDeckSummary) {
    // Importing assembles new decks, so it waits until the editor is closed, as on the desktop
    // toolbar.
    libraryItems = isEditing
      ? [savedDecks]
      : [
          ask('new-deck', LuPlus, t('deck.newDeck')),
          savedDecks,
          ask('import-deck-text', ImportIcon, t('deck.importTextListTitle')),
          ask('export-all-decks', ExportIcon, t('deck.exportAllDecks'), savedDeckCount === 0)
        ];
  }

  // Up to nine actions in one undivided list read as equal choices. Grouped, the sheet says
  // which act on the open deck, which take it somewhere, and which reach the rest of the library.
  const groups = [
    { id: 'deck', labelKey: 'deck.menuThisDeck', items: deckItems },
    { id: 'use', labelKey: 'deck.menuPlayShare', items: useItems },
    { id: 'library', labelKey: 'deck.menuLibrary', items: libraryItems }
  ].filter(({ items }) => items.length > 0);
  if (!selectedDeckSummary && !isEditing) groups.reverse();

  return (
    <>
      {hasDeckBar ? null : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="page-menu-button sm:hidden"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
        >
          <LuEllipsis aria-hidden="true" />
          {t('common.pageMenuShort')}
        </button>
      )}

      <BottomSheet isOpen={isOpen} onClose={() => setIsOpen(false)} labelledBy="page-menu-title">
        <h3 id="page-menu-title" className="text-xs font-semibold text-fg-muted mb-3">
          {t('common.pageMenu')}: {t('common.decksTab')}
        </h3>
        <div className="flex flex-col gap-3 pb-2">
          {groups.map(({ id, labelKey, items }) => (
            <div
              key={id}
              role="group"
              aria-labelledby={`page-menu-${id}`}
              className="grid grid-cols-3 gap-1.5 min-[23rem]:gap-2"
            >
              <h4 id={`page-menu-${id}`} className="col-span-3 text-xs font-semibold text-fg-muted">
                {t(labelKey)}
              </h4>
              {items.map(({ label, icon: Icon, run, disabled }) => (
                <button
                  key={label}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setIsOpen(false);
                    run();
                  }}
                  className="page-menu-item flex min-h-20 min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface-1 px-0.5 min-[23rem]:px-1.5 py-2.5 text-center text-xs min-[23rem]:text-sm font-semibold leading-tight text-fg hover:bg-surface-2 active:scale-[0.99] transition duration-150 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className="text-fg-muted" aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="max-w-full wrap-break-word">{label}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </BottomSheet>
    </>
  );
}

export default MobilePageMenu;

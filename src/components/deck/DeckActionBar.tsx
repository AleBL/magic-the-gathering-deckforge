import { RefObject, useId, useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronDown, LuEllipsis, LuPlus } from 'react-icons/lu';
import {
  CopyPlusIcon,
  D20Icon,
  ExportIcon,
  PanelCloseIcon,
  PanelIcon,
  PencilIcon,
  PortraitIcon,
  PrinterIcon,
  ScalesIcon,
  ScrollIcon,
  SlidersIcon,
  SwordsIcon,
  TagIcon,
  TrashIcon
} from '../icons';
import { Card } from '../../types/Card';
import { Deck } from '../../types/Deck';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { dispatchPendingAction } from '../../hooks/usePendingAction';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import type { PendingAction } from '../../store/useDeckStore';
import type { IconType } from 'react-icons';
import { keepOnScreen } from '../../utils/keepOnScreen';
import { moveMenuFocus } from '../../utils/menuFocus';

/** One shape for every action in the bar; only Edit, on a saved deck, is primary. */
const BAR_BUTTON =
  'flex items-center justify-center gap-1.5 w-11 h-11 sm:w-8 sm:h-8 md:w-auto md:px-3 rounded-lg text-xs font-medium transition-colors duration-150 active:scale-[0.98]';
const BAR_PRIMARY = 'bg-primary text-on-primary hover:bg-primary-hover';
const BAR_SECONDARY = 'bg-surface-1 border border-line-strong text-fg hover:bg-surface-2';

interface DeckAction {
  key: string;
  icon: IconType;
  label: string;
  run: () => void;
}

interface DeckMenuGroup {
  labelKey: string;
  actions: DeckAction[];
}

/** The deck's More menu, every action in sight under what it is about; Delete stands apart. */
function DeckMoreMenuPanel({
  groups,
  danger,
  onClose
}: {
  groups: DeckMenuGroup[];
  danger?: DeckAction;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const headingId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    keepOnScreen(panel);
    panel.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus({ preventScroll: true });
    // The header moves its actions as it pins itself, and the open menu with them.
    const follow = () => keepOnScreen(panel);
    window.addEventListener('scroll', follow, { capture: true, passive: true });
    return () => window.removeEventListener('scroll', follow, { capture: true });
  }, []);

  const button = ({ key, icon: Icon, label, run }: DeckAction, className: string) => (
    <button
      key={key}
      type="button"
      role="menuitem"
      onClick={() => {
        onClose();
        run();
      }}
      className={className}
    >
      <Icon aria-hidden="true" />
      <span>{label}</span>
    </button>
  );

  return (
    <div
      ref={panelRef}
      className="deck-menu"
      role="menu"
      tabIndex={-1}
      aria-label={t('common.moreActions')}
      onKeyDown={moveMenuFocus}
    >
      <div className="deck-menu-groups">
        {groups.map(({ labelKey, actions }) => (
          <div key={labelKey} role="group" aria-labelledby={`${headingId}-${labelKey}`}>
            <h4 id={`${headingId}-${labelKey}`}>{t(labelKey)}</h4>
            <div className="deck-menu-items">{actions.map((action) => button(action, 'deck-menu-item'))}</div>
          </div>
        ))}
      </div>
      {danger ? <div className="deck-menu-danger">{button(danger, 'deck-menu-item')}</div> : null}
    </div>
  );
}

interface DeckActionBarProps {
  cards: Card[];
  selectedDeck?: Deck | null;
  onPlaytest: () => void;
  onPrintProxies?: () => void;
  /** Mostrado apenas quando há deck selecionado */
  onLoadDeckToEdit?: () => void;
  /** The open deck's version history; it used to sit in the band above the panes. */
  onOpenHistory?: () => void;
  /** Hides or shows the contents page (the saved decks list) beside the open deck. */
  onToggleDeckList?: () => void;
  isDeckListShown?: boolean;
  /** Opens the view options (list, grid, stack, grouping) from the More menu. */
  onOpenDisplaySettings: () => void;
  /** The More button, which the view options panel hangs from. */
  moreButtonRef: RefObject<HTMLButtonElement | null>;
}

function DeckActionBar({
  cards,
  selectedDeck,
  onPlaytest,
  onPrintProxies,
  onLoadDeckToEdit,
  onOpenHistory,
  onToggleDeckList,
  isDeckListShown = true,
  onOpenDisplaySettings,
  moreButtonRef
}: DeckActionBarProps) {
  const { t } = useTranslation();
  const [showExportMenu, setShowExportMenu] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  useEscapeKey(() => setShowExportMenu(false), showExportMenu);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const ask = (key: PendingAction, icon: IconType, label: string): DeckAction => ({
    key,
    icon,
    label,
    run: () => dispatchPendingAction(key)
  });
  const hasCards = cards.length > 0;
  // What the deck's entry in the contents offers is here too: looking for "Duplicate" with the deck
  // open found nothing.
  const groups: DeckMenuGroup[] = [
    {
      labelKey: 'deck.menuThisDeck',
      actions: [
        ...(selectedDeck
          ? [
              ask('cover-selected-deck', PortraitIcon, t('deck.setCover')),
              ask('tag-selected-deck', TagIcon, t('deckTags.edit')),
              ask('duplicate-selected-deck', CopyPlusIcon, t('deck.duplicateDeck')),
              ask('new-from-selected-deck', LuPlus, t('deck.newDeckFromThis')),
              ask('compare-selected-deck', ScalesIcon, t('deckCompare.compareWith'))
            ]
          : []),
        ...(onOpenHistory
          ? [{ key: 'history', icon: ScrollIcon, label: t('deck.versionHistory'), run: onOpenHistory }]
          : [])
      ]
    },
    {
      labelKey: 'deck.menuPlayShare',
      actions: [
        ...(hasCards ? [ask('export-deck', ExportIcon, t('deck.export'))] : []),
        ...(hasCards && onPrintProxies
          ? [{ key: 'print', icon: PrinterIcon, label: t('print.printProxies'), run: onPrintProxies }]
          : []),
        {
          key: 'life',
          icon: SwordsIcon,
          label: t('lifeCounter.title'),
          run: () => emitAppEvent(APP_EVENTS.openLifeCounter)
        }
      ]
    },
    {
      labelKey: 'deck.menuScreen',
      actions: [
        { key: 'view', icon: SlidersIcon, label: t('common.viewMode'), run: onOpenDisplaySettings },
        ...(onToggleDeckList
          ? [
              {
                key: 'list',
                icon: isDeckListShown ? PanelCloseIcon : PanelIcon,
                label: isDeckListShown ? t('deck.hideDeckList') : t('deck.showDeckList'),
                run: onToggleDeckList
              }
            ]
          : [])
      ]
    }
  ].filter(({ actions }) => actions.length > 0);

  return (
    // Hidden below `sm`: the navbar's MobilePageMenu (visible at the same
    // breakpoint) owns every action here — playtest/print/export plus
    // edit/back-to-decks when a saved deck is selected.
    <div className="hidden sm:flex flex-wrap gap-2 items-center" data-open-deck={selectedDeck ? '' : undefined}>
      {selectedDeck && onLoadDeckToEdit ? (
        <div className="relative group/tooltip inline-flex items-center">
          <button
            type="button"
            onClick={onLoadDeckToEdit}
            className={`${BAR_BUTTON} ${BAR_PRIMARY}`}
            aria-label={t('common.edit')}
          >
            <PencilIcon className="text-sm shrink-0" />
            <span className="hidden md:inline">{t('common.edit')}</span>
          </button>
        </div>
      ) : null}

      {/* Playtest button — hidden below sm: the multi-zone simulator isn't
          usable on phone-width screens, so we don't expose an entry point there. */}
      {cards.length > 0 ? (
        <div className="hidden sm:inline-flex relative group/tooltip items-center">
          <button
            id="playtest-btn"
            type="button"
            onClick={onPlaytest}
            // One primary per screen: Edit on a saved deck, Done in the editor. Playtest is
            // secondary in both, beside them.
            className={`${BAR_BUTTON} ${BAR_SECONDARY}`}
            aria-label={t('playtest.playtest')}
          >
            <D20Icon className="text-sm shrink-0" />
            <span className="hidden md:inline">{t('playtest.playtest')}</span>
          </button>
        </div>
      ) : null}

      <div className="relative inline-flex items-center" ref={dropdownRef}>
        <div className="relative group/tooltip inline-flex items-center">
          <button
            ref={moreButtonRef}
            type="button"
            onClick={() => setShowExportMenu(!showExportMenu)}
            className={`${BAR_BUTTON} ${BAR_SECONDARY} ${showExportMenu ? 'bg-surface-2' : ''}`}
            aria-label={t('common.moreActions')}
            aria-haspopup="menu"
            aria-expanded={showExportMenu}
          >
            <LuEllipsis className="text-sm shrink-0" />
            <span className="hidden md:inline">{t('collection.moreActions')}</span>
            <LuChevronDown
              className={`text-xs transition-transform duration-200 ${showExportMenu ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
        {showExportMenu ? (
          <DeckMoreMenuPanel
            groups={groups}
            danger={selectedDeck ? ask('delete-selected-deck', TrashIcon, t('deck.delete')) : undefined}
            onClose={() => setShowExportMenu(false)}
          />
        ) : null}
      </div>
    </div>
  );
}

export default DeckActionBar;

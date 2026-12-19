import { ReactNode, RefObject, useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LuChevronDown,
  LuChevronLeft,
  LuChevronRight,
  LuClipboardList,
  LuCopy,
  LuCopyPlus,
  LuDices,
  LuDownload,
  LuEllipsis,
  LuFileOutput,
  LuGitCompareArrows,
  LuHistory,
  LuImage,
  LuLink,
  LuPanelLeftClose,
  LuPanelLeftOpen,
  LuPlus,
  LuPrinter,
  LuSettings2,
  LuSlidersHorizontal,
  LuSquarePen,
  LuSwords,
  LuTag,
  LuTrash2,
  LuX
} from 'react-icons/lu';
import { Card } from '../../types/Card';
import { Deck } from '../../types/Deck';
import { DeckFormatType } from '../../types/enums';
import { downloadAsJson } from '../../services/fileDownload';
import { buildShareUrl } from '../../services/deckShare';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { dispatchPendingAction } from '../../hooks/usePendingAction';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import type { PendingAction } from '../../store/useDeckStore';
import type { IconType } from 'react-icons';

/** One shape for every action in the bar; only Edit, on a saved deck, is primary. */
const BAR_BUTTON =
  'flex items-center justify-center gap-1.5 w-11 h-11 sm:w-8 sm:h-8 md:w-auto md:px-3 rounded-lg text-xs font-medium transition-colors duration-150 active:scale-[0.98]';
/** An icon-only button at every width: a saved deck's close, beside the More menu. */
const BAR_ICON =
  'flex items-center justify-center w-11 h-11 sm:w-8 sm:h-8 rounded-lg text-xs font-medium transition-colors duration-150 active:scale-[0.98]';
const BAR_PRIMARY = 'bg-primary text-on-primary hover:bg-primary-hover';
const BAR_SECONDARY = 'bg-surface-1 border border-line-strong text-fg hover:bg-surface-2';
const BAR_GHOST = 'text-fg-secondary hover:bg-surface-2 hover:text-fg';
const MENU_ITEM =
  'w-full text-left px-4 py-2 text-sm text-fg-secondary hover:bg-surface-2 hover:text-fg flex items-center gap-2 cursor-pointer';

interface DeckAction {
  key: PendingAction;
  icon: IconType;
  label: string;
  danger?: boolean;
}

interface DeckMoreMenuPanelProps {
  className: string;
  item: (onClick: () => void) => () => void;
  exportItems: ReactNode;
  printItem: ReactNode;
  deckActions: DeckAction[];
  onOpenDisplaySettings?: () => void;
  onOpenHistory?: () => void;
  onToggleDeckList?: () => void;
  isDeckListShown: boolean;
}

/**
 * A saved deck's More menu, in pages like the profile menu: the first holds what is used most
 * (the view, Export ›, print, the history, Manage ›, the contents page, Delete), and Export and
 * Manage open their own page with a way back. Seventeen items in one column had no order.
 */
function DeckMoreMenuPanel({
  className,
  item,
  exportItems,
  printItem,
  deckActions,
  onOpenDisplaySettings,
  onOpenHistory,
  onToggleDeckList,
  isDeckListShown
}: DeckMoreMenuPanelProps) {
  const { t } = useTranslation();
  const [page, setPage] = useState<'main' | 'export' | 'manage'>('main');
  const panelRef = useRef<HTMLDivElement>(null);

  // A new page takes the focus to its first item, so the keyboard does not stay on a button
  // that has gone.
  useEffect(() => {
    panelRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
  }, [page]);

  const manageActions = deckActions.filter((action) => !action.danger);
  const dangerActions = deckActions.filter((action) => action.danger);
  const back = (title: string) => (
    <button
      type="button"
      role="menuitem"
      onClick={() => setPage('main')}
      className={`${MENU_ITEM} font-semibold text-fg`}
    >
      <LuChevronLeft className="shrink-0 text-fg-muted" />
      {title}
    </button>
  );
  const actionButton = ({ key, icon: Icon, label, danger }: DeckAction) => (
    <button
      key={key}
      type="button"
      role="menuitem"
      onClick={item(() => dispatchPendingAction(key))}
      className={
        danger
          ? 'w-full text-left px-4 py-2 text-sm flex items-center gap-2 cursor-pointer text-danger hover:bg-danger-soft'
          : MENU_ITEM
      }
    >
      <Icon className={`shrink-0 ${danger ? '' : 'text-fg-muted'}`} />
      {label}
    </button>
  );

  if (page === 'export') {
    return (
      <div ref={panelRef} className={className} role="menu" aria-label={t('deck.export')}>
        {back(t('deck.export'))}
        <div className="my-1 h-px bg-line" role="separator" />
        {exportItems}
      </div>
    );
  }

  if (page === 'manage') {
    return (
      <div ref={panelRef} className={className} role="menu" aria-label={t('deck.manageDeck')}>
        {back(t('deck.manageDeck'))}
        <div className="my-1 h-px bg-line" role="separator" />
        {manageActions.map(actionButton)}
      </div>
    );
  }

  return (
    <div ref={panelRef} className={className} role="menu" aria-label={t('common.moreActions')}>
      {onOpenDisplaySettings ? (
        <button type="button" role="menuitem" onClick={item(onOpenDisplaySettings)} className={MENU_ITEM}>
          <LuSlidersHorizontal className="text-fg-muted shrink-0" />
          {t('common.viewMode')}
        </button>
      ) : null}
      {exportItems ? (
        <button
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          onClick={() => setPage('export')}
          className={MENU_ITEM}
        >
          <LuFileOutput className="text-fg-muted shrink-0" />
          <span className="flex-1">{t('deck.export')}</span>
          <LuChevronRight className="shrink-0 text-fg-muted" />
        </button>
      ) : null}
      {printItem}
      {onOpenHistory ? (
        <button type="button" role="menuitem" onClick={item(onOpenHistory)} className={MENU_ITEM}>
          <LuHistory className="text-fg-muted shrink-0" />
          {t('deck.versionHistory')}
        </button>
      ) : null}
      <button
        type="button"
        role="menuitem"
        onClick={item(() => emitAppEvent(APP_EVENTS.openLifeCounter))}
        className={MENU_ITEM}
      >
        <LuSwords className="text-fg-muted shrink-0" />
        {t('lifeCounter.title')}
      </button>
      {manageActions.length > 0 ? (
        <button
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          onClick={() => setPage('manage')}
          className={MENU_ITEM}
        >
          <LuSettings2 className="text-fg-muted shrink-0" />
          <span className="flex-1">{t('deck.manageDeck')}</span>
          <LuChevronRight className="shrink-0 text-fg-muted" />
        </button>
      ) : null}
      {onToggleDeckList ? (
        <button type="button" role="menuitem" onClick={item(onToggleDeckList)} className={MENU_ITEM}>
          {isDeckListShown ? (
            <LuPanelLeftClose className="text-fg-muted shrink-0" />
          ) : (
            <LuPanelLeftOpen className="text-fg-muted shrink-0" />
          )}
          {isDeckListShown ? t('deck.hideDeckList') : t('deck.showDeckList')}
        </button>
      ) : null}
      {dangerActions.length > 0 ? <div className="my-1 h-px bg-line" role="separator" /> : null}
      {dangerActions.map(actionButton)}
    </div>
  );
}

/**
 * Hover tooltip for the icon-only action buttons. Hidden at lg and up, where
 * each button shows its text label inline instead.
 */
function ActionTooltip({ label }: { label: string }) {
  return (
    <div className="lg:hidden absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max p-2 bg-slate-900 dark:bg-slate-950 text-white text-xs text-center rounded-lg shadow-xl border border-slate-700 dark:border-slate-800 opacity-0 pointer-events-none group-hover/tooltip:opacity-100 transition duration-300 z-50 transform translate-y-1 group-hover/tooltip:translate-y-0 whitespace-nowrap">
      <p className="font-medium leading-none">{label}</p>
    </div>
  );
}

interface DeckActionBarProps {
  cards: Card[];
  selectedDeck?: Deck | null;
  showToast: (text: string) => void;
  onPlaytest: () => void;
  onPrintProxies?: () => void;
  /** Mostrado apenas quando há deck selecionado */
  onLoadDeckToEdit?: () => void;
  onDeselectDeck?: () => void;
  /** The open deck's version history; it used to sit in the band above the panes. */
  onOpenHistory?: () => void;
  /** Hides or shows the contents page (the saved decks list) beside the open deck. */
  onToggleDeckList?: () => void;
  isDeckListShown?: boolean;
  /** Opens the view options (list, grid, stack, grouping) from the More menu of a saved deck. */
  onOpenDisplaySettings?: () => void;
  /** The More button, which the view options panel hangs from. */
  moreButtonRef?: RefObject<HTMLButtonElement | null>;
}

function DeckActionBar({
  cards,
  selectedDeck,
  showToast,
  onPlaytest,
  onPrintProxies,
  onLoadDeckToEdit,
  onDeselectDeck,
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

  const handleCopyDeckList = () => {
    if (cards.length === 0) return;
    const counts: Record<string, { count: number; card: Card }> = {};
    cards.forEach((c) => {
      const key = `${c.name}|${c.set}|${c.collector_number}`;
      if (counts[key]) counts[key].count += 1;
      else counts[key] = { count: 1, card: c };
    });
    const listStr = Object.values(counts)
      .map(({ count, card }) => {
        const setCode = card.set ? card.set.toUpperCase() : '';
        const collNum = card.collector_number || '';
        return `${count} ${card.name}${setCode ? ` (${setCode})` : ''}${collNum ? ` ${collNum}` : ''}`;
      })
      .join('\n');
    navigator.clipboard.writeText(listStr).then(() => showToast(t('deck.listCopied')));
  };

  const handleCopyArenaFormat = () => {
    if (cards.length === 0) return;
    const counts: Record<string, { count: number; card: Card }> = {};
    cards.forEach((c) => {
      const key = `${c.name}|${c.set}|${c.collector_number}`;
      if (counts[key]) counts[key].count += 1;
      else counts[key] = { count: 1, card: c };
    });
    const arenaStr = Object.values(counts)
      .map(({ count, card }) => {
        const setCode = card.set ? card.set.toUpperCase() : 'SET';
        const collNum = card.collector_number || '1';
        return `${count} ${card.name} (${setCode}) ${collNum}`;
      })
      .join('\n');
    navigator.clipboard.writeText(arenaStr).then(() => showToast(t('strategy.exportArenaCopied')));
  };

  const handleCopyShareLink = () => {
    if (cards.length === 0) return;
    const deck: Deck = selectedDeck ?? {
      id: '',
      name: t('deck.unnamedDeck'),
      format: DeckFormatType.FREEFORM,
      cards,
      createdAt: new Date().toISOString()
    };
    navigator.clipboard.writeText(buildShareUrl(deck)).then(() => showToast(t('export.linkCopied')));
  };

  const handleDownloadDecFile = () => {
    if (cards.length === 0) return;
    const counts: Record<string, { count: number; card: Card }> = {};
    cards.forEach((c) => {
      const key = `${c.name}|${c.set}|${c.collector_number}`;
      if (counts[key]) counts[key].count += 1;
      else counts[key] = { count: 1, card: c };
    });
    const decContent = Object.values(counts)
      .map(({ count, card }) => {
        const setCode = card.set ? card.set.toUpperCase() : '';
        const collNum = card.collector_number || '';
        return `${count} ${card.name}${setCode ? ` (${setCode})` : ''}${collNum ? ` ${collNum}` : ''}`;
      })
      .join('\r\n');
    const blob = new Blob([decContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedDeck?.name || 'deck'}.dec`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(t('deck.deckExported'));
  };

  if (cards.length === 0 && !selectedDeck) return null;

  const closeMenu = () => setShowExportMenu(false);
  const item = (onClick: () => void) => () => {
    closeMenu();
    onClick();
  };

  // What the deck's entry in the contents offers, here too: looking for "Duplicate" with the
  // deck open found nothing. Delete is last, in the danger role.
  const deckActions: DeckAction[] = [
    { key: 'duplicate-selected-deck', icon: LuCopyPlus, label: t('deck.duplicateDeck') },
    { key: 'new-from-selected-deck', icon: LuPlus, label: t('deck.newDeckFromThis') },
    { key: 'cover-selected-deck', icon: LuImage, label: t('deck.setCover') },
    { key: 'tag-selected-deck', icon: LuTag, label: t('deckTags.edit') },
    { key: 'compare-selected-deck', icon: LuGitCompareArrows, label: t('deckCompare.compareWith') },
    { key: 'delete-selected-deck', icon: LuTrash2, label: t('deck.delete'), danger: true }
  ];

  // The ways out of the app for this list, shared by the editor's Export menu and a saved
  // deck's More menu.
  const exportItems = (
    <>
      <button type="button" role="menuitem" onClick={item(handleCopyShareLink)} className={MENU_ITEM}>
        <LuLink className="text-fg-muted shrink-0" />
        {t('export.copyLink')}
      </button>
      <button type="button" role="menuitem" onClick={item(handleDownloadDecFile)} className={MENU_ITEM}>
        <LuDownload className="text-fg-muted shrink-0" />
        {t('strategy.downloadDec')}
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={item(() => downloadAsJson(selectedDeck || { cards }, `${selectedDeck?.name || 'deck'}.json`))}
        className={MENU_ITEM}
      >
        <LuDownload className="text-fg-muted shrink-0" />
        {t('export.downloadJson')}
      </button>
      <button type="button" role="menuitem" onClick={item(handleCopyArenaFormat)} className={MENU_ITEM}>
        <LuClipboardList className="text-fg-muted shrink-0" />
        {t('strategy.exportArena')}
      </button>
      <button type="button" role="menuitem" onClick={item(handleCopyDeckList)} className={MENU_ITEM}>
        <LuCopy className="text-fg-muted shrink-0" />
        {t('deck.copyList')}
      </button>
    </>
  );

  const printItem = onPrintProxies ? (
    <button type="button" role="menuitem" onClick={item(onPrintProxies)} className={MENU_ITEM}>
      <LuPrinter className="text-fg-muted shrink-0" />
      {t('print.printProxies')}
    </button>
  ) : null;

  const menuPanel =
    'absolute top-full right-0 mt-2 w-60 rounded-lg shadow-lg bg-surface-1 border border-line z-50 py-1.5 animate-in fade-in slide-in-from-top-2 duration-200 origin-top-right';

  // A saved deck shows its two actions, Playtest and Edit, and puts the rest — the view, export,
  // version history and the contents page — behind one More button.
  const grouped = Boolean(selectedDeck);

  return (
    // Hidden below `sm`: the navbar's MobilePageMenu (visible at the same
    // breakpoint) owns every action here — playtest/print/export plus
    // edit/back-to-decks when a saved deck is selected.
    <div className="hidden sm:flex flex-wrap gap-2 items-center">
      {!grouped && cards.length > 0 ? (
        <div className="relative inline-flex items-center" ref={dropdownRef}>
          <div className="relative group/tooltip inline-flex items-center">
            <button
              type="button"
              onClick={() => setShowExportMenu(!showExportMenu)}
              className={`${BAR_BUTTON} ${BAR_SECONDARY} ${showExportMenu ? 'bg-surface-2' : ''}`}
              aria-label={t('deck.export')}
              aria-haspopup="menu"
              aria-expanded={showExportMenu}
            >
              <LuFileOutput className="text-sm shrink-0" />
              <span className="hidden lg:inline">{t('deck.export')}</span>
              <LuChevronDown
                className={`text-xs transition-transform duration-200 ${showExportMenu ? 'rotate-180' : ''}`}
              />
            </button>
            {!showExportMenu && <ActionTooltip label={t('deck.export')} />}
          </div>
          {showExportMenu ? (
            <div className={menuPanel} role="menu">
              {exportItems}
              {printItem ? (
                <>
                  <div className="my-1 h-px bg-line" role="separator" />
                  {printItem}
                </>
              ) : null}
            </div>
          ) : null}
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
            <LuDices className="text-sm shrink-0" />
            <span className="hidden md:inline">{t('playtest.playtest')}</span>
          </button>
          <ActionTooltip label={t('playtest.playtest')} />
        </div>
      ) : null}

      {selectedDeck && onLoadDeckToEdit ? (
        <div className="relative group/tooltip inline-flex items-center">
          <button
            type="button"
            onClick={onLoadDeckToEdit}
            className={`${BAR_BUTTON} ${BAR_PRIMARY}`}
            aria-label={t('common.edit')}
          >
            <LuSquarePen className="text-sm shrink-0" />
            <span className="hidden md:inline">{t('common.edit')}</span>
          </button>
          <ActionTooltip label={t('common.edit')} />
        </div>
      ) : null}

      {grouped ? (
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
            {!showExportMenu && <ActionTooltip label={t('common.moreActions')} />}
          </div>
          {showExportMenu ? (
            <DeckMoreMenuPanel
              className={menuPanel}
              item={item}
              exportItems={cards.length > 0 ? exportItems : null}
              printItem={cards.length > 0 ? printItem : null}
              deckActions={deckActions}
              onOpenDisplaySettings={onOpenDisplaySettings}
              onOpenHistory={onOpenHistory}
              onToggleDeckList={onToggleDeckList}
              isDeckListShown={isDeckListShown}
            />
          ) : null}
        </div>
      ) : null}

      {onDeselectDeck ? (
        <div className="relative group/tooltip inline-flex items-center">
          <button
            type="button"
            onClick={onDeselectDeck}
            className={`${grouped ? BAR_ICON : BAR_BUTTON} ${BAR_GHOST}`}
            aria-label={t('deck.closeDeck')}
            title={t('deck.closeDeck')}
          >
            <LuX className="text-sm shrink-0" />
            {grouped ? null : <span className="hidden lg:inline">{t('deck.closeDeck')}</span>}
          </button>
          <ActionTooltip label={t('deck.closeDeck')} />
        </div>
      ) : null}
    </div>
  );
}

export default DeckActionBar;

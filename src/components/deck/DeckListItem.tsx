import {
  memo,
  useState,
  useRef,
  useEffect,
  useMemo,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent
} from 'react';
import { createPortal } from 'react-dom';
import { useMenuPosition } from '../../hooks/useMenuPosition';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useTranslation } from 'react-i18next';
import {
  LuCopyPlus,
  LuDownload,
  LuEllipsis,
  LuGitCompareArrows,
  LuHistory,
  LuImage,
  LuLayers,
  LuPlus,
  LuSquarePen,
  LuTag,
  LuTrash2
} from 'react-icons/lu';
import { Deck, DeckFormat } from '../../types/Deck';
import { DeckFormatType } from '../../types/enums';
import { validateDeck } from '../../utils/deckValidator';
import { resolveDeckCoverArt } from '../../utils/deckCover';
import { getSymbolUrl } from '../../utils/symbolHelper';
import { FormatChip } from './FormatChip';
import { dispatchPendingAction } from '../../hooks/usePendingAction';

/** The nearest ancestor that scrolls vertically, or null when only the page does. */
function scrollParentOf(node: HTMLElement): HTMLElement | null {
  for (let el = node.parentElement; el; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if (overflowY === 'auto' || overflowY === 'scroll') return el;
  }
  return null;
}

const COLOR_ORDER = ['W', 'U', 'B', 'R', 'G'];
const MENU_ITEM_BASE =
  'w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left focus-visible:outline-none [&>svg]:text-base';
const MENU_ITEM = `${MENU_ITEM_BASE} text-fg hover:bg-surface-2 focus-visible:bg-surface-2 [&>svg]:text-fg-muted`;
const MENU_ITEM_DANGER = `${MENU_ITEM_BASE} text-danger hover:bg-danger-soft focus-visible:bg-danger-soft`;

/** Arrow keys, Home and End move between the items of an open menu, which loops. */
function moveMenuFocus(event: ReactKeyboardEvent<HTMLElement>) {
  const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  if (items.length === 0) return;
  const current = items.indexOf(document.activeElement as HTMLElement);
  let next: number | null = null;
  if (event.key === 'ArrowDown') next = (current + 1) % items.length;
  else if (event.key === 'ArrowUp') next = (current - 1 + items.length) % items.length;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = items.length - 1;
  if (next === null) return;
  event.preventDefault();
  items[next].focus();
}

interface DeckListItemProps {
  deck: Deck;
  isSelected: boolean;
  isEditing: boolean;
  onSelect: (deck: Deck) => void;
  /** Double-click: select and commit — the modal uses it to pick a deck and close. */
  onActivate?: (deck: Deck) => void;
  onEdit: (
    id: string,
    name: string,
    format: DeckFormat,
    cards: Deck['cards'],
    notes?: string,
    relatedTokens?: Deck['relatedTokens']
  ) => void;
  onExport: (deck: Deck) => void;
  onDuplicate: (deck: Deck) => void;
  onNewFrom: (deck: Deck) => void;
  onDelete: (deck: Deck) => void;
  onChangeCover: (deck: Deck) => void;
  onCompare?: (deck: Deck) => void;
  onEditTags?: (deck: Deck) => void;
  /**
   * `entry` for the contents page beside the open deck: from lg up the cover fades in behind
   * the right of the row. `cover` for the all-decks shelf: the cover is the entry, with the
   * name and format under it, at every width.
   */
  variant?: 'entry' | 'cover';
}

export const DeckListItem = memo(function DeckListItem({
  deck,
  isSelected,
  isEditing,
  onSelect,
  onActivate,
  onEdit,
  onExport,
  onDuplicate,
  onNewFrom,
  onDelete,
  onChangeCover,
  onCompare,
  onEditTags,
  variant = 'entry'
}: DeckListItemProps) {
  const { t } = useTranslation();
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  // In a portal, outside every scroller: drawn in the row, the sidebar lane and the all-decks
  // dialog clipped it.
  const menuStyle = useMenuPosition(menuTriggerRef, menuRef, showExportMenu);
  const boxRef = useRef<HTMLDivElement>(null);

  const closeMenu = (restoreFocus: boolean) => {
    setShowExportMenu(false);
    if (restoreFocus) menuTriggerRef.current?.focus();
  };
  useEscapeKey(() => closeMenu(true), showExportMenu);

  // Opening from the keyboard puts focus on the first item, as a menu does. A click made by
  // Enter or Space reports `detail` 0; a pointer click counts its presses. Only once the menu
  // is placed: it stays hidden until then, and a hidden element takes no focus.
  const openedByKeyboardRef = useRef(false);
  const isMenuPlaced = showExportMenu && menuStyle.visibility !== 'hidden';
  useEffect(() => {
    if (!isMenuPlaced || !openedByKeyboardRef.current) return;
    openedByKeyboardRef.current = false;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [isMenuPlaced]);

  // Bring the selected deck into view when it becomes the selection. Without this, picking a
  // deck in the all-decks modal left the sidebar scrolled wherever it happened to be, so the
  // deck you just chose was often off-screen once the modal closed.
  //
  // Only when it is actually out of view: scrolling something already on screen is motion for
  // nothing, and a smooth scroll keeps the whole layout moving — enough to make a click land
  // on a shifting target.
  // "In view" means inside the rail's own scroller as well as the window: from lg up the list
  // scrolls on its own, and a row past its edge is hidden however high the window is.
  useEffect(() => {
    const node = boxRef.current;
    if (!isSelected || !node) return;

    const rect = node.getBoundingClientRect();
    const scroller = scrollParentOf(node);
    const bounds = scroller?.getBoundingClientRect();
    const top = Math.max(0, bounds?.top ?? 0);
    const bottom = Math.min(window.innerHeight, bounds?.bottom ?? window.innerHeight);
    const fullyVisible = rect.top >= top && rect.bottom <= bottom;
    if (fullyVisible) return;

    node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [isSelected]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (exportMenuRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setShowExportMenu(false);
    }
    if (showExportMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showExportMenu]);

  const isCover = variant === 'cover';
  const validation = validateDeck(deck.cards, deck.format || DeckFormatType.FREEFORM);
  const coverArt = resolveDeckCoverArt(deck);
  const identity = useMemo(
    () =>
      COLOR_ORDER.filter((color) =>
        deck.cards.some((card) => (card.color_identity ?? card.colors ?? []).includes(color))
      ),
    [deck.cards]
  );

  const runFromMenu = (action: () => void) => (event: ReactMouseEvent) => {
    event.stopPropagation();
    setShowExportMenu(false);
    action();
  };

  return (
    // The entry is not itself a button: the deck's name is, stretched over the whole entry
    // (.deck-box-open), so the more-actions button sits beside it instead of inside a button.
    <div
      ref={boxRef}
      className={`deck-box ${isCover ? 'deck-box-cover' : 'deck-box-entry'} cursor-pointer ${isSelected ? 'deck-box-active' : 'deck-box-inactive'}`}
    >
      {/* In the contents the cover is a band fading in behind the right of the row, so the
          whole library still fits on screen; below lg the row drops it and stays text only. */}
      <div className={isCover ? 'deck-box-art' : 'deck-box-art art-fade-right hidden lg:block'}>
        {coverArt ? (
          <img src={coverArt} alt="" loading="lazy" className="deck-box-art-image" />
        ) : (
          <div className="deck-box-art-placeholder">
            <LuLayers />
          </div>
        )}
      </div>

      <div className="deck-box-body min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="deck-box-open deck-box-title-compact text-left"
            aria-current={isSelected ? 'true' : undefined}
            onClick={() => onSelect(deck)}
            onDoubleClick={() => onActivate?.(deck)}
            onKeyDown={(e) => {
              // Enter is the keyboard equivalent of the double-click shortcut; Space just selects.
              if (e.key === 'Enter' && onActivate) {
                e.preventDefault();
                onActivate(deck);
              }
            }}
          >
            {deck.name}
          </button>
          {isEditing && <span className="deck-list-item-editing-badge" title={t('deck.editingDeck')} />}
        </div>
        <div className="deck-list-item-meta pointer-events-none">
          {identity.length > 0 && (
            <span role="img" className="flex shrink-0 items-center gap-0.5" aria-label={identity.join('')}>
              {identity.map((color) => (
                <img key={color} src={getSymbolUrl(`{${color}}`)} alt="" className="w-3.5 h-3.5" />
              ))}
            </span>
          )}
          {/* The count beside the colours, then the format: last, the count wrapped to a line
              of its own under a wide format tag. */}
          <span className="shrink-0 text-xs text-fg-muted">{deck.cards.length}</span>
          <FormatChip format={deck.format || DeckFormatType.FREEFORM} isValid={validation.isValid} />
          {deck.tags?.length ? (
            <span className="min-w-0 truncate text-xs text-fg-muted">{deck.tags.join(', ')}</span>
          ) : null}
        </div>
      </div>

      <div className="deck-box-menu relative shrink-0 pointer-events-auto" ref={exportMenuRef}>
        <button
          ref={menuTriggerRef}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openedByKeyboardRef.current = e.detail === 0;
            setShowExportMenu((open) => !open);
          }}
          aria-haspopup="menu"
          aria-expanded={showExportMenu}
          className="flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-surface-3 hover:text-fg transition-colors duration-150"
          title={t('common.moreActions')}
          aria-label={`${t('common.moreActions')} ${deck.name}`}
        >
          <LuEllipsis className="text-base" />
        </button>
        {showExportMenu
          ? createPortal(
              // Events from a portal still bubble through React to the row: without stopping them
              // a click between items, or Enter on one, selected the deck behind the menu.
              <div
                ref={menuRef}
                role="menu"
                tabIndex={-1}
                aria-label={`${t('common.moreActions')} ${deck.name}`}
                style={menuStyle}
                onClick={(event) => event.stopPropagation()}
                onDoubleClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                  event.stopPropagation();
                  if (event.key === 'Tab') closeMenu(false);
                  else moveMenuFocus(event);
                }}
                className="z-(--z-dialog) w-64 overflow-y-auto overscroll-contain rounded-xl border border-line-strong bg-surface-1 py-1.5 shadow-xl animate-fadeIn"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={runFromMenu(() =>
                    onEdit(
                      deck.id,
                      deck.name,
                      deck.format || DeckFormatType.FREEFORM,
                      deck.cards,
                      deck.notes,
                      deck.relatedTokens
                    )
                  )}
                  className={MENU_ITEM}
                >
                  <LuSquarePen className="shrink-0" />
                  {t('common.edit')}
                </button>
                <button type="button" role="menuitem" onClick={runFromMenu(() => onExport(deck))} className={MENU_ITEM}>
                  <LuDownload className="shrink-0" />
                  {t('deck.export')}
                </button>
                {/* The version history, as in the open deck's More menu: open the deck, then it. */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={runFromMenu(() => {
                    onSelect(deck);
                    dispatchPendingAction('open-history');
                  })}
                  className={MENU_ITEM}
                >
                  <LuHistory className="shrink-0" />
                  {t('deck.versionHistory')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={runFromMenu(() => onDuplicate(deck))}
                  className={MENU_ITEM}
                >
                  <LuCopyPlus className="shrink-0" />
                  {t('deck.duplicateDeck')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={runFromMenu(() => onNewFrom(deck))}
                  className={MENU_ITEM}
                >
                  <LuPlus className="shrink-0" />
                  {t('deck.newDeckFromThis')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={runFromMenu(() => onChangeCover(deck))}
                  className={MENU_ITEM}
                >
                  <LuImage className="shrink-0" />
                  {t('deck.setCover')}
                </button>
                {onEditTags ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={runFromMenu(() => onEditTags(deck))}
                    className={MENU_ITEM}
                  >
                    <LuTag className="shrink-0" />
                    {t('deckTags.edit')}
                  </button>
                ) : null}
                {onCompare ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={runFromMenu(() => onCompare(deck))}
                    className={MENU_ITEM}
                  >
                    <LuGitCompareArrows className="shrink-0" />
                    {t('deckCompare.compareWith')}
                  </button>
                ) : null}
                {/* Destructive, so it sits apart at the end and asks for confirmation upstream. */}
                <div className="my-1 h-px bg-line" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={runFromMenu(() => onDelete(deck))}
                  className={MENU_ITEM_DANGER}
                >
                  <LuTrash2 className="shrink-0" />
                  {t('deck.delete')}
                </button>
              </div>,
              document.body
            )
          : null}
      </div>
    </div>
  );
});

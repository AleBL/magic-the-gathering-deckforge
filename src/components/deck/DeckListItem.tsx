import { memo, useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useMenuPosition } from '../../hooks/useMenuPosition';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuEllipsis, LuPlus } from 'react-icons/lu';
import {
  CopyPlusIcon,
  D20Icon,
  ExportIcon,
  GrimoireIcon,
  PencilIcon,
  PortraitIcon,
  ScalesIcon,
  ScrollIcon,
  TagIcon,
  TrashIcon
} from '../icons';
import { Deck } from '../../types/Deck';
import { DeckFormatType } from '../../types/enums';
import { validateDeck } from '../../utils/deckValidator';
import { cardArtCrop, coverStyle, deckCloth, resolveDeckCoverCard } from '../../utils/deckCover';
import { deckColorIdentity } from '../../utils/deckSuggestions';
import { CardArt } from '../card/CardArt';
import { ColorPips } from './ColorPips';
import { deckCount } from './deckCount';
import { FormatChip } from './FormatChip';
import { moveMenuFocus } from '../../utils/menuFocus';
import { dispatchPendingAction } from '../../hooks/usePendingAction';

/** The nearest ancestor that scrolls vertically, or null when only the page does. */
function scrollParentOf(node: HTMLElement): HTMLElement | null {
  for (let el = node.parentElement; el; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if (overflowY === 'auto' || overflowY === 'scroll') return el;
  }
  return null;
}

const MENU_ITEM_BASE =
  'w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left focus-visible:outline-none [&>svg]:text-base';
const MENU_ITEM = `${MENU_ITEM_BASE} text-fg hover:bg-surface-2 focus-visible:bg-surface-2 [&>svg]:text-fg-muted`;
const MENU_ITEM_DANGER = `${MENU_ITEM_BASE} text-danger hover:bg-danger-soft focus-visible:bg-danger-soft`;

interface DeckListItemProps {
  deck: Deck;
  isSelected: boolean;
  onSelect: (deck: Deck) => void;
  /** Double-click: select and commit — the modal uses it to pick a deck and close. */
  onActivate?: (deck: Deck) => void;
  onEdit: (deck: Deck) => void;
  onExport: (deck: Deck) => void;
  onDuplicate: (deck: Deck) => void;
  onNewFrom: (deck: Deck) => void;
  onDelete: (deck: Deck) => void;
  onChangeCover: (deck: Deck) => void;
  onCompare?: (deck: Deck) => void;
  onEditTags: (deck: Deck) => void;
  /**
   * `entry` for the contents page beside the open deck: the cover takes the right of the row.
   * `cover` for the all-decks shelf: a book bound in the deck's color, its cover art set into
   * the board over the name and format.
   */
  variant?: 'entry' | 'cover';
}

export const DeckListItem = memo(function DeckListItem({
  deck,
  isSelected,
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
  useClickOutside(() => closeMenu(false), showExportMenu, exportMenuRef, menuRef);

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

  const isCover = variant === 'cover';
  const validation = validateDeck(deck.cards, deck.format || DeckFormatType.FREEFORM);
  const cover = resolveDeckCoverCard(deck);
  const hasArt = Boolean(cardArtCrop(cover));
  const colors = useMemo(() => deckColorIdentity(deck.cards), [deck.cards]);

  const actions: [IconType, string, () => void][] = [
    [PencilIcon, t('common.edit'), () => onEdit(deck)],
    [ExportIcon, t('deck.export'), () => onExport(deck)],
    [
      ScrollIcon,
      t('deck.versionHistory'),
      () => {
        onSelect(deck);
        dispatchPendingAction('open-history');
      }
    ],
    [CopyPlusIcon, t('deck.duplicateDeck'), () => onDuplicate(deck)],
    [LuPlus, t('deck.newDeckFromThis'), () => onNewFrom(deck)],
    [PortraitIcon, t('deck.setCover'), () => onChangeCover(deck)],
    [TagIcon, t('deckTags.edit'), () => onEditTags(deck)]
  ];
  if (onCompare) actions.push([ScalesIcon, t('deckCompare.compareWith'), () => onCompare(deck)]);

  const menuItem = ([Icon, label, run]: (typeof actions)[number], className: string) => (
    <button
      key={label}
      type="button"
      role="menuitem"
      onClick={() => {
        setShowExportMenu(false);
        run();
      }}
      className={className}
    >
      <Icon className="shrink-0" />
      {label}
    </button>
  );

  return (
    // The entry is not itself a button: the deck's name is, stretched over the whole entry
    // (.deck-box-open), so the more-actions button sits beside it instead of inside a button.
    <div
      ref={boxRef}
      data-deck={deck.id}
      data-cloth={deckCloth(deck.cards)}
      className={`deck-box ${isCover ? 'deck-box-cover' : 'deck-box-entry'} cursor-pointer ${isSelected ? 'deck-box-active' : 'deck-box-inactive'}`}
    >
      {hasArt || isCover ? (
        <div className="deck-box-art">
          {hasArt ? (
            <CardArt card={cover} loading="lazy" className="deck-box-art-image" style={coverStyle(deck)} />
          ) : (
            <div className="deck-box-art-placeholder">
              <GrimoireIcon />
            </div>
          )}
        </div>
      ) : null}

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
        </div>
        <div className="deck-list-item-meta pointer-events-none">
          <ColorPips colors={colors} />
          {/* The count beside the colours, then the format: last, the count wrapped to a line
              of its own under a wide format tag. */}
          <span className="deck-box-count">{deckCount(deck, t)}</span>
          <FormatChip format={deck.format || DeckFormatType.FREEFORM} isValid={validation.isValid} />
          {deck.tags?.length ? (
            <span className="min-w-0 truncate text-xs text-fg-muted">{deck.tags.join(', ')}</span>
          ) : null}
        </div>
      </div>

      <div className="deck-box-menu relative shrink-0 pointer-events-auto" ref={exportMenuRef}>
        {isCover ? null : (
          <span className="deck-box-quick max-sm:hidden!">
            <button
              type="button"
              onClick={() => onEdit(deck)}
              title={t('common.edit')}
              aria-label={`${t('common.edit')} ${deck.name}`}
            >
              <PencilIcon aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                onSelect(deck);
                dispatchPendingAction('playtest-deck');
              }}
              title={t('playtest.playtest')}
              aria-label={`${t('playtest.playtest')} ${deck.name}`}
            >
              <D20Icon aria-hidden="true" />
            </button>
          </span>
        )}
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
                {actions.map((action) => menuItem(action, MENU_ITEM))}
                {/* Destructive, so it sits apart at the end and asks for confirmation upstream. */}
                <div className="my-1 h-px bg-line" role="separator" />
                {menuItem([TrashIcon, t('deck.delete'), () => onDelete(deck)], MENU_ITEM_DANGER)}
              </div>,
              document.body
            )
          : null}
      </div>
    </div>
  );
});

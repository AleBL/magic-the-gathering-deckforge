import { Dispatch, KeyboardEvent, SetStateAction, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuChevronDown } from 'react-icons/lu';
import { SearchFilters as SearchFiltersType } from '../../types';
import { useSearchFilters } from '../../hooks/useSearchFilters';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { getSymbolUrl } from '../../utils/symbolHelper';
import { TypeEmblem } from '../icons';

interface CardFilterBarProps {
  filters: SearchFiltersType;
  setFilters: Dispatch<SetStateAction<SearchFiltersType>>;
  /**
   * Full-text layout for the mobile filters sheet and the collection's filters panel, every
   * colour and type with its complete localized name — neither a swatch letter nor a hover title works on touch, and a
   * horizontal scroll strip hides most types off-screen with no hint that there's more to
   * swipe to.
   */
  mobileLayout?: boolean;
}

interface TypeFilterMenuProps {
  readonly types: { code: string; name: string }[];
  readonly selected: string[];
  readonly onToggle: (code: string) => void;
}

/**
 * The card types folded into one chip. It names what it holds ("Type: Creature", "Types: 2") and
 * takes the selection's sea green while any is set, so a filter never hides behind it. Its list
 * stays open while types are ticked: several are often wanted together.
 */
function TypeFilterMenu({ types, selected, onToggle }: TypeFilterMenuProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  useEscapeKey(close, open);

  useEffect(() => {
    if (!open) return undefined;
    listRef.current?.querySelector<HTMLButtonElement>('[role="menuitemcheckbox"]')?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const moveFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const items = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemcheckbox"]') ?? []);
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    items[(current + step + items.length) % items.length]?.focus();
  };

  const first = types.find((type) => selected.includes(type.code));
  const label =
    selected.length === 0
      ? t('search.typeMenu')
      : selected.length === 1 && first
        ? t('search.typeMenuOne', { name: first.name })
        : t('search.typeMenuMany', { count: selected.length });

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={`flex items-center gap-1.5 min-h-9 px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer border ${
          selected.length > 0
            ? 'bg-select-soft border-select text-fg'
            : 'bg-surface-1 border-line-strong text-fg hover:bg-surface-2'
        }`}
      >
        {label}
        <LuChevronDown
          aria-hidden="true"
          className={`shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open ? (
        <div
          ref={listRef}
          id={menuId}
          role="menu"
          aria-label={t('search.typeMenu')}
          tabIndex={-1}
          onKeyDown={moveFocus}
          className="animate-dropdownEnter absolute left-0 z-[var(--z-dropdown)] mt-1.5 grid w-max grid-cols-[repeat(2,minmax(9rem,auto))] gap-1 rounded-xl border border-line bg-surface-1 p-1.5 shadow-lg"
        >
          {types.map((type) => {
            const isActive = selected.includes(type.code);
            return (
              <button
                key={type.code}
                type="button"
                role="menuitemcheckbox"
                aria-checked={isActive}
                onClick={() => onToggle(type.code)}
                className={`flex min-h-10 items-center gap-2 whitespace-nowrap rounded-lg border px-2.5 pr-3.5 text-left text-sm transition-colors duration-150 ${
                  isActive
                    ? 'border-select bg-select-soft text-fg'
                    : 'border-transparent text-fg-secondary hover:bg-surface-2 hover:text-fg'
                }`}
              >
                <LuCheck aria-hidden="true" className={`shrink-0 text-select ${isActive ? '' : 'invisible'}`} />
                <TypeEmblem type={type.code} className="type-emblem-chip" />
                {type.name}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default function CardFilterBar({ filters, setFilters, mobileLayout = false }: CardFilterBarProps) {
  const { colors, types, toggleColor, toggleType } = useSearchFilters(filters, setFilters);

  // Mana symbols are the only coloured iconography in the app, and every pip shows its colour,
  // so each reads at a glance. Selection is the sea-green ring (desktop) or tint (sheet), which
  // reads without colour vision too.
  const pipClass = 'w-5 h-5 shrink-0 select-none';

  if (mobileLayout) {
    // The colours three across and the types as chips that wrap, all by name: two columns of
    // eight full-width rows filled the sheet's first screen before the collection and rarity.
    return (
      <div className="flex flex-col gap-3 py-2 w-full">
        <div className="filter-colors grid grid-cols-3 gap-1.5">
          {colors.map((color: { code: string; name: string }) => {
            const isActive = filters.colors.includes(color.code);
            return (
              <button
                key={color.code}
                type="button"
                onClick={() => toggleColor(color.code)}
                aria-pressed={isActive}
                title={color.name}
                className={`flex items-center gap-1.5 w-full min-w-0 min-h-11 px-2 py-2 rounded-xl text-xs font-medium transition-colors duration-150 cursor-pointer border ${
                  isActive
                    ? 'bg-select-soft text-fg border-select'
                    : 'bg-surface-1 text-fg-secondary border-line hover:bg-surface-2'
                }`}
              >
                <img src={getSymbolUrl(`{${color.code}}`)} alt="" className={pipClass} />
                <span className="truncate">{color.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {types.map((type: { code: string; name: string }) => {
            const isActive = filters.types.includes(type.code);
            return (
              <button
                key={type.code}
                type="button"
                onClick={() => toggleType(type.code)}
                aria-pressed={isActive}
                className={`flex items-center min-h-11 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors duration-150 cursor-pointer border ${
                  isActive
                    ? 'bg-select-soft text-fg border-select'
                    : 'bg-surface-1 text-fg-secondary border-line hover:bg-surface-2'
                }`}
              >
                <TypeEmblem type={type.code} className="type-emblem-chip" />
                {type.name}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    // The colours and the types share one row. Measured on the row, not the window: the editor's
    // search pane is narrow on a wide window, and a viewport breakpoint squeezed the types.
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 @5xl:flex-nowrap @5xl:items-start py-1 sm:py-1.5 w-full">
      {/* Colors */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {colors.map((color: { code: string; name: string }) => {
          const isActive = filters.colors.includes(color.code);
          return (
            <button
              key={color.code}
              type="button"
              onClick={() => toggleColor(color.code)}
              className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-150 ${
                isActive
                  ? 'bg-surface-1 ring-2 ring-select ring-offset-2 ring-offset-surface-0'
                  : 'bg-surface-1 border border-line hover:bg-surface-2'
              }`}
              title={color.name}
              aria-label={color.name}
              aria-pressed={isActive}
            >
              <img src={getSymbolUrl(`{${color.code}}`)} alt="" className={pipClass} />
            </button>
          );
        })}
      </div>

      {/* Divider between colors and types when they sit side by side. */}
      <div className="hidden @5xl:block w-px self-stretch bg-surface-3" />

      {/* Types: every chip where the row holds them on one line; below that (the editor's
          pane, a tablet, a small laptop) one "Type" menu, since eight chips wrapped into two to
          five rows ahead of the first result. */}
      <div className="hidden @5xl:flex flex-wrap items-center gap-2 @5xl:flex-1">
        {types.map((type: { code: string; name: string }) => {
          const isActive = filters.types.includes(type.code);
          return (
            <button
              key={type.code}
              type="button"
              onClick={() => toggleType(type.code)}
              aria-pressed={isActive}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                isActive
                  ? 'bg-select-soft border border-select text-fg'
                  : 'bg-surface-1 text-fg-secondary border border-line hover:bg-surface-2 hover:text-fg'
              }`}
            >
              <TypeEmblem type={type.code} className="type-emblem-chip" />
              {type.name}
            </button>
          );
        })}
      </div>
      <div className="@5xl:hidden">
        <TypeFilterMenu types={types} selected={filters.types} onToggle={toggleType} />
      </div>
    </div>
  );
}

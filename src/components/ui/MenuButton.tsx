import { KeyboardEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { LuChevronDown } from 'react-icons/lu';
import { keepOnScreen } from '../../utils/keepOnScreen';
import { useEscapeKey } from '../../hooks/useEscapeKey';

export interface MenuButtonItem {
  key: string;
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  /** Destructive: drawn in the danger role, and best kept last. */
  danger?: boolean;
}

interface MenuButtonProps {
  label: string;
  /** Fewer words on the button than its accessible name, which must contain them. */
  shownLabel?: string;
  icon?: ReactNode;
  items: MenuButtonItem[];
  /** The trigger's own classes, so it matches the toolbar it sits in. */
  buttonClassName: string;
  /** Hide the text label below a breakpoint; the button keeps it as its accessible name. */
  labelClassName?: string;
  /** Off for a row's ⋯ button, which says it opens a menu without the arrow. */
  chevron?: boolean;
}

/**
 * A button that opens a short list of actions. Destructive actions live in one of these rather
 * than on a toolbar (DESIGN.md), and each still asks before it runs.
 *
 * Keyboard: Enter or Space opens and focuses the first item, the arrow keys move, Escape closes
 * and returns focus to the button. A pointer press outside closes it too.
 */
export function MenuButton({
  label,
  shownLabel = label,
  icon,
  items,
  buttonClassName,
  labelClassName = '',
  chevron = true
}: MenuButtonProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  useEscapeKey(close, open);

  useEffect(() => {
    if (!open) return undefined;
    const menu = menuRef.current;
    menu?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
    if (menu) keepOnScreen(menu);
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const moveFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const enabled = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? []
    );
    const current = enabled.indexOf(document.activeElement as HTMLButtonElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    enabled[(current + step + enabled.length) % enabled.length]?.focus();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((value) => !value)}
        className={buttonClassName}
      >
        {icon}
        <span className={labelClassName}>{shownLabel}</span>
        {chevron ? <LuChevronDown className="text-xs shrink-0" aria-hidden="true" /> : null}
      </button>
      {open ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label={label}
          tabIndex={-1}
          onKeyDown={moveFocus}
          className="app-menu absolute right-0 z-[var(--z-dropdown)] mt-1 min-w-52 rounded-xl border border-line bg-surface-1 p-1 shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className={`dropdown-item rounded-lg disabled:opacity-50 disabled:cursor-not-allowed ${item.danger ? 'text-danger' : ''}`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

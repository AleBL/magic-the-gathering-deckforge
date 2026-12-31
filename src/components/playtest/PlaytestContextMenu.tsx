import type { IconType } from 'react-icons';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface PlaytestMenuAction {
  label: string;
  run: () => void;
  icon?: IconType;
  danger?: boolean;
}

/** `'divider'` draws a line between two groups of actions. */
export type PlaytestMenuItem = PlaytestMenuAction | 'divider';

interface PlaytestContextMenuProps {
  at: { x: number; y: number };
  items: PlaytestMenuItem[];
  onClose: () => void;
  /** Drawn a shade up, for a menu that opens over a surface of the menu's own color. */
  raised?: boolean;
}

/** The menu a right-click opens on the table. A press outside or Escape closes it. */
export function PlaytestContextMenu({ at, items, onClose, raised = false }: PlaytestContextMenuProps) {
  const menuRef = useFocusTrap<HTMLDivElement>(true);
  useEscapeKey(onClose);
  useClickOutside(onClose, true, menuRef);

  return (
    <div
      ref={menuRef}
      className={`fixed z-[var(--z-playtest-menu)] border border-line-strong shadow-2xl rounded-xl py-1 w-48 animate-fadeIn ${raised ? 'bg-surface-2' : 'bg-surface-1 font-medium'}`}
      style={{ top: at.y, left: at.x }}
    >
      {items.map((item, index) => {
        if (item === 'divider') return <div key={index} className="h-px bg-surface-2 my-1" />;
        const { label, run, icon: Icon, danger } = item;
        return (
          <button
            key={label}
            type="button"
            className={`flex w-full items-center gap-2 text-left px-4 py-2 text-sm transition-colors cursor-pointer ${raised ? 'hover:bg-surface-3' : 'hover:bg-surface-2'} ${danger ? 'text-danger' : 'text-fg'}`}
            onClick={() => {
              run();
              onClose();
            }}
          >
            {Icon ? <Icon className="text-xs" /> : null}
            {label}
          </button>
        );
      })}
    </div>
  );
}

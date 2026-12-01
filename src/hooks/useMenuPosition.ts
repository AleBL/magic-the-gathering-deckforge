import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

/** Between the trigger and the menu. */
const GAP = 4;
/** Kept clear between the menu and the window's edge. */
const MARGIN = 8;

const HIDDEN: CSSProperties = { position: 'fixed', top: 0, left: 0, visibility: 'hidden' };

/**
 * Where a menu opened from a trigger sits, for a menu rendered in a portal with
 * `position: fixed`. Drawn inside its row, the deck menu was clipped by whatever scrolled
 * around it (the sidebar lane, the all-decks dialog) and showed one item of eight.
 *
 * It opens below the trigger when it fits, above when that side is roomier, and is aligned to
 * the trigger's right edge without leaving the window. A menu taller than the side it opens
 * on scrolls inside itself. Placed again on scroll and resize, so it follows its trigger.
 */
export function useMenuPosition(
  triggerRef: RefObject<HTMLElement | null>,
  menuRef: RefObject<HTMLElement | null>,
  isOpen: boolean
): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>(HIDDEN);

  useLayoutEffect(() => {
    if (!isOpen) return undefined;

    const place = () => {
      const trigger = triggerRef.current;
      const menu = menuRef.current;
      if (!trigger || !menu) return;

      const rect = trigger.getBoundingClientRect();
      const width = menu.offsetWidth;
      const height = menu.scrollHeight;
      const below = window.innerHeight - rect.bottom - GAP - MARGIN;
      const above = rect.top - GAP - MARGIN;
      const left = Math.max(MARGIN, Math.min(rect.right - width, window.innerWidth - width - MARGIN));

      setStyle(
        height > below && above > below
          ? { position: 'fixed', left, bottom: window.innerHeight - rect.top + GAP, maxHeight: above }
          : { position: 'fixed', left, top: rect.bottom + GAP, maxHeight: below }
      );
    };

    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      setStyle(HIDDEN);
    };
  }, [isOpen, triggerRef, menuRef]);

  return style;
}

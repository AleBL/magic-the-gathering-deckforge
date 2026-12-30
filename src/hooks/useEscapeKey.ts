import { useEffect, useRef } from 'react';
import { pushSurface } from '../services/backStack';
import { useShortcutHandler } from './useShortcutHandler';

/**
 * Registers on the registry's modal layer and consumes Escape, so it reaches the surface the
 * user is looking at and stops there: without that arbitration, closing a context menu also
 * closed the modal hosting it. Other keys fall through, which is what still lets Ctrl+K
 * toggle the command palette shut while the palette is open.
 *
 * The browser's Back, a phone's way out, closes the same surface.
 */
export function useEscapeKey(onEscape: () => void, active = true) {
  const latest = useRef(onEscape);
  useEffect(() => {
    latest.current = onEscape;
  });
  useEffect(() => (active ? pushSurface(() => latest.current()) : undefined), [active]);

  useShortcutHandler(
    (event) => {
      if (event.key !== 'Escape') return false;
      onEscape();
      return true;
    },
    { layer: 'modal', active }
  );
}

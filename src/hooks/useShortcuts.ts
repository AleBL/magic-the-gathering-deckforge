import { useShortcutHandler } from './useShortcutHandler';

interface ShortcutOptions {
  onSearchFocus?: () => void;
  onEscape?: () => void;
  onSaveDeck?: () => void;
}

/** A key typed into a field is text, not a shortcut. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
}

/** Read at dispatch time: the platform check has to see the event that just fired. */
function isModifierKeyPressed(event: KeyboardEvent): boolean {
  const safeNavigator: Navigator & { userAgentData?: { platform?: string } } = navigator;
  const isMacOS = safeNavigator.userAgentData?.platform === 'macOS' || /Mac/i.test(navigator.userAgent);
  return isMacOS ? event.metaKey : event.ctrlKey;
}

/**
 * The app-wide bindings, on the registry's bottom layer: a modal or the playtest above
 * them takes the key first, and only what neither of them claimed lands here.
 */
export function useShortcuts({ onSearchFocus, onEscape, onSaveDeck }: ShortcutOptions) {
  useShortcutHandler(
    (event) => {
      const hasModifierKey = isModifierKeyPressed(event);
      const pressedKey = event.key.toLowerCase();

      // Escape stays unprevented: it is the browser's own dismiss key.
      if (event.key === 'Escape' && onEscape) {
        onEscape();
        return true;
      }

      // "/" goes to the search, as on most sites. Ctrl+F used to, and took the browser's own
      // find away; Ctrl+P (playtest) took printing. Both are the browser's again.
      if (event.key === '/' && !hasModifierKey && !isTypingTarget(event.target) && onSearchFocus) {
        event.preventDefault();
        onSearchFocus();
        return true;
      }

      if (hasModifierKey && pressedKey === 's' && onSaveDeck) {
        event.preventDefault();
        onSaveDeck();
        return true;
      }

      return false;
    },
    { layer: 'app' }
  );
}

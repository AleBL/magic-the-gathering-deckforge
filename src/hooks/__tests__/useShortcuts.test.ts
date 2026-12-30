import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useShortcuts } from '../useShortcuts';

/**
 * The keyboard layer had one silent bug already (see useEscapeKey): a shortcut that quietly
 * stops firing looks like nothing at all. These pin which key reaches which handler, and that
 * the browser's own binding is only suppressed when the app actually handled the key.
 */

const press = (key: string, modifiers: Partial<KeyboardEventInit> = {}) => {
  const event = new KeyboardEvent('keydown', { key, cancelable: true, ...modifiers });
  window.dispatchEvent(event);
  return event;
};

const setUserAgent = (value: string) => Object.defineProperty(navigator, 'userAgent', { value, configurable: true });

const ORIGINAL_UA = navigator.userAgent;

beforeEach(() => setUserAgent('Mozilla/5.0 (X11; Linux x86_64)'));
afterEach(() => setUserAgent(ORIGINAL_UA));

describe('useShortcuts', () => {
  it('calls onEscape for a bare Escape', () => {
    const onEscape = vi.fn();
    renderHook(() => useShortcuts({ onEscape }));

    press('Escape');

    expect(onEscape).toHaveBeenCalledTimes(1);
  });

  it('routes each shortcut to its own handler', () => {
    const handlers = {
      onSearchFocus: vi.fn(),
      onSaveDeck: vi.fn()
    };
    renderHook(() => useShortcuts(handlers));

    press('/');
    press('s', { ctrlKey: true });

    expect(handlers.onSearchFocus).toHaveBeenCalledTimes(1);
    expect(handlers.onSaveDeck).toHaveBeenCalledTimes(1);
  });

  it('ignores the save letter without its modifier', () => {
    const onSaveDeck = vi.fn();
    renderHook(() => useShortcuts({ onSaveDeck }));

    press('s');

    expect(onSaveDeck).not.toHaveBeenCalled();
  });

  // Find and print are the browser's: Ctrl+F once jumped to the search and Ctrl+P to the
  // playtest, and nothing in the page could be found or printed with the usual keys.
  it('leaves Ctrl+F and Ctrl+P to the browser', () => {
    renderHook(() => useShortcuts({ onSearchFocus: vi.fn(), onSaveDeck: vi.fn() }));

    expect(press('f', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(press('p', { ctrlKey: true }).defaultPrevented).toBe(false);
  });

  it('types a slash into a field instead of jumping to the search', () => {
    const onSearchFocus = vi.fn();
    renderHook(() => useShortcuts({ onSearchFocus }));
    const field = document.createElement('input');
    document.body.appendChild(field);

    const event = new KeyboardEvent('keydown', { key: '/', cancelable: true, bubbles: true });
    field.dispatchEvent(event);

    expect(onSearchFocus).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    field.remove();
  });

  // Clear deck had Ctrl+Shift+N, which Chrome keeps for a private window. Autosave removed the
  // action, and the combination now belongs to the browser alone.
  it('leaves Ctrl+Shift+N to the browser', () => {
    renderHook(() => useShortcuts({ onSearchFocus: vi.fn(), onSaveDeck: vi.fn() }));

    expect(press('n', { ctrlKey: true, shiftKey: true }).defaultPrevented).toBe(false);
  });

  // Suppressing the browser's own Ctrl+S when nothing handles it would leave the user with
  // no save at all.
  it('only prevents the browser default when the shortcut is handled', () => {
    const { unmount } = renderHook(() => useShortcuts({}));
    expect(press('s', { ctrlKey: true }).defaultPrevented).toBe(false);
    unmount();

    renderHook(() => useShortcuts({ onSaveDeck: vi.fn() }));
    expect(press('s', { ctrlKey: true }).defaultPrevented).toBe(true);
  });

  it('leaves Escape unprevented, so dialogs further up can still act on it', () => {
    renderHook(() => useShortcuts({ onEscape: vi.fn() }));

    expect(press('Escape').defaultPrevented).toBe(false);
  });

  it('uses Cmd on a Mac and Ctrl elsewhere', () => {
    setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)');
    const onMac = vi.fn();
    const { unmount } = renderHook(() => useShortcuts({ onSaveDeck: onMac }));

    press('s', { ctrlKey: true });
    expect(onMac, 'Ctrl should not trigger the shortcut on a Mac').not.toHaveBeenCalled();
    press('s', { metaKey: true });
    expect(onMac).toHaveBeenCalledTimes(1);
    unmount();

    setUserAgent('Mozilla/5.0 (X11; Linux x86_64)');
    const onLinux = vi.fn();
    renderHook(() => useShortcuts({ onSaveDeck: onLinux }));

    press('s', { metaKey: true });
    expect(onLinux, 'Meta should not trigger the shortcut off a Mac').not.toHaveBeenCalled();
    press('s', { ctrlKey: true });
    expect(onLinux).toHaveBeenCalledTimes(1);
  });

  it('is case-insensitive, so Caps Lock does not disable the shortcuts', () => {
    const onSaveDeck = vi.fn();
    renderHook(() => useShortcuts({ onSaveDeck }));

    press('S', { ctrlKey: true });

    expect(onSaveDeck).toHaveBeenCalledTimes(1);
  });

  it('stops listening once unmounted', () => {
    const onEscape = vi.fn();
    const { unmount } = renderHook(() => useShortcuts({ onEscape }));

    unmount();
    press('Escape');

    expect(onEscape).not.toHaveBeenCalled();
  });
});

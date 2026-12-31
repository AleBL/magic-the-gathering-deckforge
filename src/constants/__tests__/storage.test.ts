import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS, readStored, writeStored } from '../storage';

describe('readStored', () => {
  beforeEach(() => localStorage.clear());

  it('reads the current key when it is set', () => {
    localStorage.setItem(STORAGE_KEYS.darkMode, 'false');
    expect(readStored(STORAGE_KEYS.darkMode)).toBe('false');
  });

  // The whole point of the migration: someone who chose light mode on an older build
  // must not be silently flipped back to the default on their next visit.
  it('falls back to the pre-prefix key', () => {
    localStorage.setItem('darkMode', 'false');
    expect(readStored(STORAGE_KEYS.darkMode)).toBe('false');
  });

  it('moves the legacy value onto the new key and clears the old one', () => {
    localStorage.setItem('visualEffects', 'false');

    readStored(STORAGE_KEYS.visualEffects);

    expect(localStorage.getItem(STORAGE_KEYS.visualEffects)).toBe('false');
    expect(localStorage.getItem('visualEffects')).toBeNull();
  });

  it('prefers the current key when both exist', () => {
    localStorage.setItem(STORAGE_KEYS.darkMode, 'true');
    localStorage.setItem('darkMode', 'false');
    expect(readStored(STORAGE_KEYS.darkMode)).toBe('true');
  });

  // null and 'false' must stay distinguishable: null means "never chose", which is what
  // makes dark mode follow the OS instead of forcing a default.
  it('returns null when neither key is set', () => {
    expect(readStored(STORAGE_KEYS.darkMode)).toBeNull();
  });

  it('preserves a stored "false" rather than treating it as unset', () => {
    localStorage.setItem('darkMode', 'false');
    expect(readStored(STORAGE_KEYS.darkMode)).not.toBeNull();
  });

  it('has no legacy fallback for keys that were always prefixed', () => {
    localStorage.setItem('language', 'es');
    expect(readStored(STORAGE_KEYS.language)).toBeNull();
  });
});

// Unguarded, one blocked read was enough for the whole app to open on its error screen.
describe('a browser that blocks storage', () => {
  beforeEach(() => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access is denied', 'SecurityError');
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('reads as never chosen, and says the change was not kept', () => {
    expect(readStored(STORAGE_KEYS.darkMode)).toBeNull();
    expect(writeStored(STORAGE_KEYS.darkMode, 'true')).toBe(false);
    expect(writeStored(STORAGE_KEYS.darkMode, null)).toBe(false);
  });
});

it('keeps an old value it has no room to move', () => {
  localStorage.setItem('darkMode', 'false');
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('The storage is full', 'QuotaExceededError');
  });
  expect(readStored(STORAGE_KEYS.darkMode)).toBe('false');
  setItem.mockRestore();
  expect(localStorage.getItem('darkMode')).toBe('false');
});

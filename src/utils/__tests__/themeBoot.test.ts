import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../../constants/storage';

// Loaded by index.html ahead of the app, so it repeats the storage keys instead of importing them.
const boot = new Function(readFileSync('src/assets/icons/theme-boot.js', 'utf8'));
const root = document.documentElement;
const systemIsDark = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches }));

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  root.classList.remove('dark');
  delete root.dataset.desk;
});

describe('the theme before the first paint', () => {
  it('takes the saved theme and desk over the system', () => {
    systemIsDark(false);
    localStorage.setItem(STORAGE_KEYS.darkMode, 'true');
    localStorage.setItem(STORAGE_KEYS.deskColor, 'wine');
    boot();
    expect(root).toHaveClass('dark');
    expect(root.dataset.desk).toBe('wine');

    systemIsDark(true);
    localStorage.setItem(STORAGE_KEYS.darkMode, 'false');
    boot();
    expect(root).not.toHaveClass('dark');
  });

  it('follows the system, on the green desk, while nothing is saved', () => {
    systemIsDark(true);
    boot();
    expect(root).toHaveClass('dark');
    expect(root.dataset.desk).toBe('green');
  });
});

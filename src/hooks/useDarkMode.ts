import { SetStateAction, useCallback, useLayoutEffect, useState } from 'react';

import { transitionTo } from '../utils/travel';
import { STORAGE_KEYS, readStoredPreference } from '../constants/storage';

export default function useDarkMode() {
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const savedDarkMode = readStoredPreference(STORAGE_KEYS.darkMode);
    if (savedDarkMode !== null) return savedDarkMode === 'true';
    // No saved preference yet — respect the OS-level prefers-color-scheme instead of forcing dark.
    // `matchMedia` is the part that can genuinely be missing (jsdom has no implementation),
    // and with no way to read the OS preference the app's own default stands.
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
  });

  useLayoutEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_KEYS.darkMode, isDarkMode.toString());
  }, [isDarkMode]);

  const change = useCallback((next: SetStateAction<boolean>) => transitionTo('theme', () => setIsDarkMode(next)), []);

  return [isDarkMode, change] as const;
}

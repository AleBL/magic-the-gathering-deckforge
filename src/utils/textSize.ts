import { STORAGE_KEYS } from '../constants/storage';

export const TEXT_SIZES = ['sm', 'md', 'lg', 'xl', '2xl'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export function readTextSize(): TextSize {
  try {
    return TEXT_SIZES.find((size) => size === localStorage.getItem(STORAGE_KEYS.textSize)) ?? 'md';
  } catch {
    return 'md';
  }
}

/** Sets the size for the whole page (the scales are in variables.css) and remembers it. */
export function applyTextSize(size: TextSize) {
  document.documentElement.dataset.text = size;
  try {
    localStorage.setItem(STORAGE_KEYS.textSize, size);
  } catch {
    // Ignore persistence failures (e.g. private mode); the page already took the size.
  }
}

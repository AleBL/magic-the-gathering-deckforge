import { STORAGE_KEYS, readStored, writeStored } from '../constants/storage';

export const TEXT_SIZES = ['sm', 'md', 'lg', 'xl', '2xl'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export function readTextSize(): TextSize {
  const saved = readStored(STORAGE_KEYS.textSize);
  return TEXT_SIZES.find((size) => size === saved) ?? 'md';
}

/** Sets the size for the whole page (the scales are in variables.css) and remembers it. */
export function applyTextSize(size: TextSize) {
  document.documentElement.dataset.text = size;
  writeStored(STORAGE_KEYS.textSize, size);
}

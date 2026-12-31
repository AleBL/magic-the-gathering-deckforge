import { STORAGE_KEYS, readStored, writeStored } from '../constants/storage';

export const DESK_COLORS = ['green', 'blue', 'wine', 'graphite'] as const;
export type DeskColor = (typeof DESK_COLORS)[number];

export function readDeskColor(): DeskColor {
  const saved = readStored(STORAGE_KEYS.deskColor);
  return DESK_COLORS.find((color) => color === saved) ?? 'green';
}

/** Sets the cloth the book lies on (the colors are in variables.css) and remembers it. */
export function applyDeskColor(color: DeskColor) {
  document.documentElement.dataset.desk = color;
  writeStored(STORAGE_KEYS.deskColor, color);
}

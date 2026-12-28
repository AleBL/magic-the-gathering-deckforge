import { STORAGE_KEYS } from '../constants/storage';

export const DESK_COLORS = ['green', 'blue', 'wine', 'graphite'] as const;
export type DeskColor = (typeof DESK_COLORS)[number];

export function readDeskColor(): DeskColor {
  try {
    return DESK_COLORS.find((color) => color === localStorage.getItem(STORAGE_KEYS.deskColor)) ?? 'green';
  } catch {
    return 'green';
  }
}

/** Sets the cloth the book lies on (the colors are in variables.css) and remembers it. */
export function applyDeskColor(color: DeskColor) {
  document.documentElement.dataset.desk = color;
  try {
    localStorage.setItem(STORAGE_KEYS.deskColor, color);
  } catch {
    // Ignore persistence failures (e.g. private mode); the page already took the color.
  }
}

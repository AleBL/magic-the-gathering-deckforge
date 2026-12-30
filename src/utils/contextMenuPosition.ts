/** Kept clear between the menu and the window's edge. */
const MARGIN = 10;

export function clampMenuYToViewport(clientY: number, estimatedMenuHeight: number): number {
  if (window.innerHeight - clientY >= estimatedMenuHeight) return clientY;
  return window.innerHeight - (estimatedMenuHeight + MARGIN);
}

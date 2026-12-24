import { KeyboardEvent } from 'react';

const DECK_KEYS: Record<string, string> = { '+': '[data-add]', '=': '[data-add]', '-': '[data-remove]' };

/** Arrows walk the cards and + and − change the copies in the deck. Enter opens: each is a button. */
export function handleCardGridKeys(event: KeyboardEvent<HTMLElement>) {
  // Ctrl and + is the browser's zoom.
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const cells = [...event.currentTarget.children] as HTMLElement[];
  const target = event.target as HTMLElement;
  const at = cells.findIndex((cell) => cell.contains(target));
  if (at === -1 || target.closest('input, select, textarea')) return;

  const deckButton = DECK_KEYS[event.key];
  if (deckButton) {
    cells[at].querySelector<HTMLElement>(deckButton)?.click();
    return;
  }

  const columns = cells.filter((cell) => cell.offsetTop === cells[0].offsetTop).length;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
  const next = step === undefined ? undefined : cells[at + step];
  if (!next) return;
  event.preventDefault();
  next.querySelector<HTMLElement>('.card-image-button')?.focus();
  next.scrollIntoView({ block: 'nearest' });
}

/** One card at a time in the Tab order, the one in focus: a page of results was 200 stops long. */
export function keepOneTabStop(grid: HTMLElement | null, focused: Element | null) {
  if (!grid) return;
  const cells = [...grid.children];
  const active = cells.find((cell) => cell.contains(focused)) ?? cells[0];
  cells.forEach((cell) =>
    cell.querySelectorAll<HTMLElement>('button').forEach((button) => {
      button.tabIndex = cell === active ? 0 : -1;
    })
  );
}

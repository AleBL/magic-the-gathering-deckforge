import { flushSync } from 'react-dom';

/** The name that ties a playtest card to itself in two areas of the table. */
export const travelName = (playtestId: string) => `pt-${playtestId.replace(/[^\w-]/g, '_')}`;

/** The app's effects are off, or the system asks for less motion. */
export const isStill = () =>
  document.documentElement.dataset.visualEffects === 'off' ||
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * Changes the page through a view transition. `scope` stays on <html> while it runs, so the
 * stylesheet names the parts that move for this one only.
 */
export function transitionTo(scope: string, change: () => void) {
  if (isStill() || !document.startViewTransition) {
    change();
    return;
  }
  const root = document.documentElement;
  root.dataset.travel = scope;
  const transition = document.startViewTransition(() => flushSync(change));
  void transition.finished.finally(() => {
    if (root.dataset.travel === scope) delete root.dataset.travel;
  });
}

/** Opens a card's sheet from the card that was clicked: its picture grows into the sheet's. */
export function growInto(source: HTMLElement, open: () => void) {
  const picture = source.querySelector<HTMLElement>('img') ?? source;
  picture.style.viewTransitionName = 'card-sheet';
  transitionTo('sheet', () => {
    picture.style.viewTransitionName = '';
    open();
  });
}

/** Runs a card's move so the browser slides it from where it was to where it lands. */
export function travel<A extends unknown[]>(move: (...args: A) => void) {
  return (...args: A) => transitionTo('table', () => move(...args));
}

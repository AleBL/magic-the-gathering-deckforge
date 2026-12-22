import { flushSync } from 'react-dom';

/** The name that ties a playtest card to itself in two areas of the table. */
export const travelName = (playtestId: string) => `pt-${playtestId.replace(/[^\w-]/g, '_')}`;

/** Runs a card's move so the browser slides it from where it was to where it lands. */
export function travel<A extends unknown[]>(move: (...args: A) => void) {
  return (...args: A) => {
    const still =
      !document.startViewTransition ||
      document.documentElement.dataset.visualEffects === 'off' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) move(...args);
    else document.startViewTransition(() => flushSync(() => move(...args)));
  };
}

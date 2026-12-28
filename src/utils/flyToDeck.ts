import { isStill } from './travel';

/** Where cards go, on the page the search is on: its "Adding to" chip. */
const TARGET = '.search-add-target-deck';

/** An added card's picture flies to the deck it went to, so the eye learns where that is. */
export function flyToDeck(from: Element) {
  const picture = from.closest('[data-card-cell]')?.querySelector('img');
  const target = document.querySelector(TARGET);
  if (!picture || !target || isStill() || !picture.animate) return;
  const start = picture.getBoundingClientRect();
  const end = target.getBoundingClientRect();
  if (end.width === 0) return;

  const ghost = picture.cloneNode() as HTMLImageElement;
  ghost.alt = '';
  ghost.className = 'flying-card';
  Object.assign(ghost.style, {
    left: `${start.left}px`,
    top: `${start.top}px`,
    width: `${start.width}px`,
    height: `${start.height}px`
  });
  document.body.append(ghost);

  const x = end.left + end.width / 2 - (start.left + start.width / 2);
  const y = end.top + end.height / 2 - (start.top + start.height / 2);
  const flight = ghost.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${x}px, ${y}px) scale(0.12)`, opacity: 0.6 }
    ],
    { duration: 380, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' }
  );
  void flight.finished
    .then(() => target.animate([{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }], 200))
    .catch(() => undefined)
    .finally(() => ghost.remove());
}

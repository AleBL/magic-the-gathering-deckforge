import { flushSync } from 'react-dom';
import { shuffleShow } from './shuffleShow';
import cardBack from '../assets/card-back.svg';

/** The name that ties a playtest card to itself in two areas of the table. */
export const travelName = (playtestId: string) => `pt-${playtestId.replace(/[^\w-]/g, '_')}`;

/** The app's effects are off, or the system asks for less motion. */
export const isStill = () =>
  document.documentElement.dataset.visualEffects === 'off' ||
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * Changes the page through a view transition. `scope` stays on <html> while it runs, so the
 * stylesheet names the parts that move for this one only. `settle` holds the new page's picture
 * until what it shows is ready.
 */
export function transitionTo(scope: string, change: () => void, settle?: () => Promise<unknown>) {
  if (isStill() || !document.startViewTransition) {
    change();
    return undefined;
  }
  const root = document.documentElement;
  root.dataset.travel = scope;
  const transition = document.startViewTransition(async () => {
    flushSync(change);
    await settle?.();
  });
  // Skipped, by another one or by a press, it rejects: the change itself is already made.
  transition.ready.catch(() => undefined);
  void transition.finished.finally(() => {
    if (root.dataset.travel === scope) delete root.dataset.travel;
  });
  return transition;
}

/** The page takes no press while a transition runs: one ends the effect, so the next lands. */
function endAtPress(transition: ViewTransition | undefined) {
  if (!transition) return;
  const skip = () => transition.skipTransition();
  window.addEventListener('pointerdown', skip, { once: true });
  void transition.finished.finally(() => window.removeEventListener('pointerdown', skip));
}

/** The theme spreads as a circle from the switch that was pressed, or from the page's corner. */
export function revealFrom(change: () => void) {
  const pressed = document.activeElement;
  const box = pressed instanceof HTMLElement && pressed !== document.body ? pressed.getBoundingClientRect() : null;
  const x = box ? box.left + box.width / 2 : window.innerWidth;
  const y = box ? box.top + box.height / 2 : 0;
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const { style } = document.documentElement;
  style.setProperty('--reveal-x', `${x}px`);
  style.setProperty('--reveal-y', `${y}px`);
  style.setProperty('--reveal-r', `${reach}px`);
  endAtPress(transitionTo('theme', change));
}

/** Shuffles the library's backs over the table. */
export function riffle() {
  const pile = document.querySelector<HTMLElement>('.playtest-library');
  if (pile && !isStill()) shuffleShow(pile);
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

/** As long as the stylesheet's `draw` scope. */
const DRAW_MS = 640;
const COVER_NAME = 'deck-cover';
const SETTLE_LIMIT_MS = 350;

/** Waits for the new page's pictures: it is photographed once, and would show blanks without them. */
const decoded = (selector: string) =>
  Promise.race([
    Promise.allSettled(
      [...document.querySelectorAll<HTMLImageElement>(selector)].slice(0, 12).map((picture) => {
        picture.loading = 'eager';
        return picture.decode();
      })
    ),
    new Promise((resolve) => setTimeout(resolve, SETTLE_LIMIT_MS))
  ]);

/** Opens a deck from its place in a list: its cover grows into the open deck's header. */
export function growCover(deckId: string, open: () => void) {
  // The all-decks dialog stays open over the page: a cover would fly under it.
  if (isStill() || document.querySelector('[aria-modal="true"]')) return open();
  const headerArt = () => document.querySelector<HTMLElement>('.deck-header-art');
  const place = (box?: Element | null) => box?.querySelector<HTMLElement>('.deck-box-art');
  const clicked = document.activeElement?.closest<HTMLElement>('[data-deck]');
  const listed = [...document.querySelectorAll<HTMLElement>('[data-deck]')].filter(
    (box) => box.dataset.deck === deckId && box.getClientRects().length > 0
  );
  const cover = place(clicked && listed.includes(clicked) ? clicked : listed[0]);

  headerArt()?.style.removeProperty('view-transition-name');
  if (cover) cover.style.viewTransitionName = COVER_NAME;
  const transition = transitionTo(
    'deck',
    () => {
      if (cover) cover.style.viewTransitionName = '';
      open();
    },
    () => {
      headerArt()?.style.setProperty('view-transition-name', COVER_NAME);
      return decoded('.deck-header-art img, .deck-row-art img');
    }
  );
  endAtPress(transition);
  // Named past the effect, the cover was painted over whatever moved next, such as a card played.
  void transition?.finished.finally(() => headerArt()?.style.removeProperty('view-transition-name'));
}

/** The larger place of a deck on the page: its book on the opening page before its entry in the contents. */
const shelfPlace = (deckId: string) =>
  [...document.querySelectorAll<HTMLElement>('[data-deck] .deck-box-art')]
    .filter((art) => art.closest<HTMLElement>('[data-deck]')?.dataset.deck === deckId && art.getClientRects().length)
    .sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0];

/** Closes the open deck: its page folds into the deck's book, or its entry, in the list. */
export function shelveCover(deckId: string, close: () => void) {
  // The pane, not the section in it: the section runs on under the window's edge.
  const page = document.querySelector<HTMLElement>('.deck-preview-section')?.parentElement;
  if (isStill() || !page?.getClientRects().length) return close();
  page.style.viewTransitionName = COVER_NAME;
  let place: HTMLElement | null | undefined;
  const transition = transitionTo('shelve', close, () => {
    page.style.removeProperty('view-transition-name');
    // Looked for once the page has changed: the opening page's books were not there before.
    const art = shelfPlace(deckId);
    place = art?.closest<HTMLElement>('.deck-box-cover') ?? art;
    if (place) place.style.viewTransitionName = COVER_NAME;
    return decoded('.deck-opening-tile img');
  });
  endAtPress(transition);
  void transition?.finished.finally(() => place?.style.removeProperty('view-transition-name'));
}

/** Runs a card's move so the browser slides it from where it was to where it lands. */
export function travel<A extends unknown[]>(move: (...args: A) => void) {
  return (...args: A) => transitionTo('table', () => move(...args));
}

/** Draws a card: it leaves the library face down and turns over on its way to the hand. */
export function travelDraw<A extends unknown[]>(move: (...args: A) => void) {
  return (...args: A) => {
    const top = document.querySelector<HTMLElement>('.playtest-library .playtest-pile-card');
    const name = top?.style.viewTransitionName;
    const transition = transitionTo(
      'draw',
      () => move(...args),
      () => decoded('.playtest-hand-fan img')
    );
    endAtPress(transition);
    if (!transition || !name) return;
    const turn = (side: 'old' | 'new', from: number, to: number) =>
      document.documentElement.animate(
        [
          { transform: `perspective(900px) rotateY(${from}deg)`, opacity: side === 'old' ? 1 : 0, offset: 0 },
          { transform: `perspective(900px) rotateY(${side === 'old' ? to : from}deg)`, opacity: 1, offset: 0.5 },
          { transform: `perspective(900px) rotateY(${to}deg)`, opacity: side === 'old' ? 0 : 1, offset: 1 }
        ],
        { duration: DRAW_MS, fill: 'both', pseudoElement: `::view-transition-${side}(${name})` }
      );
    void transition.ready.then(
      () => {
        turn('old', 0, 90);
        turn('new', -90, 0);
      },
      () => undefined
    );
  };
}

const LEAVE_MS = 620;

/** A card leaves play: to the graveyard it goes grey as it falls, to exile it burns into light. */
export function travelAway<A extends [string, ...unknown[]]>(to: 'graveyard' | 'exile', move: (...args: A) => void) {
  return (...args: A) => {
    const transition = transitionTo(to, () => move(...args));
    if (!transition) return;
    const isExile = to === 'exile';
    const steps: Keyframe[] = isExile
      ? [
          { filter: 'brightness(1) saturate(1) blur(0)', opacity: 1 },
          { filter: 'brightness(2.4) saturate(0.5) blur(1px)', opacity: 1, offset: 0.45 },
          { filter: 'brightness(3.6) saturate(0) blur(7px)', opacity: 0, offset: 0.86 },
          { filter: 'brightness(1) saturate(1) blur(0)', opacity: 1 }
        ]
      : [
          { filter: 'grayscale(0) brightness(1)' },
          { filter: 'grayscale(1) brightness(0.55)', offset: 0.55 },
          { filter: 'grayscale(1) brightness(0.55)', offset: 0.85 },
          { filter: 'grayscale(0) brightness(1)' }
        ];
    void transition.ready.then(
      () =>
        document.documentElement.animate(steps, {
          duration: LEAVE_MS,
          easing: 'ease-in-out',
          pseudoElement: `::view-transition-image-pair(${travelName(args[0])})`
        }),
      () => undefined
    );
  };
}

const GATHER_MS = 300;
const GATHER_STEP_MS = 38;

/** A mulligan: the hand turns over and goes back to the library before the new one is dealt. */
export function gatherHand<A extends unknown[]>(move: (...args: A) => void) {
  return (...args: A) => {
    const pile = document.querySelector<HTMLElement>('.playtest-library');
    const table = pile?.closest<HTMLElement>('.modal-overlay');
    const held = [...document.querySelectorAll<HTMLElement>('.playtest-fan-slot [role="button"]')];
    if (isStill() || !pile || !table || held.length === 0) return move(...args);
    const to = pile.getBoundingClientRect();
    const moves = held.map((card, index) => {
      const from = card.getBoundingClientRect();
      const ghost = document.createElement('div');
      ghost.className = 'gathered-card';
      ghost.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px`;
      const face = card.querySelector('img')?.cloneNode() as HTMLImageElement | undefined;
      const back = new Image();
      back.src = cardBack;
      ghost.append(...(face ? [face, back] : [back]));
      table.append(ghost);
      const x = to.left + to.width / 2 - from.left - from.width / 2;
      const y = to.top + to.height / 2 - from.top - from.height / 2;
      const end = `translate(${x}px, ${y}px) rotateY(180deg) scale(${to.width / from.width})`;
      const flight = ghost.animate([{ transform: 'none' }, { transform: end }], {
        duration: GATHER_MS,
        delay: index * GATHER_STEP_MS,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'both'
      });
      return flight.finished.finally(() => ghost.remove());
    });
    const wait = (held.length - 1) * GATHER_STEP_MS + GATHER_MS * 0.6;
    table.style.setProperty('--deal-wait', `${wait}ms`);
    void Promise.allSettled(moves).then(() => setTimeout(() => table.style.removeProperty('--deal-wait'), 900));
    move(...args);
  };
}

/** Untaps the table from one side to the other, each card catching the light as it stands. */
export function untapWave(move: () => void) {
  return () => {
    const cards = [...document.querySelectorAll<HTMLElement>('[data-tapped]')];
    if (!isStill()) {
      cards
        .map((card) => ({ card, left: card.getBoundingClientRect().left }))
        .sort((a, b) => a.left - b.left)
        .forEach(({ card }, index) => {
          card.style.setProperty('--untap-wait', `${index * 55}ms`);
          card.dataset.untapping = '';
          setTimeout(
            () => {
              card.style.removeProperty('--untap-wait');
              delete card.dataset.untapping;
            },
            900 + index * 55
          );
        });
    }
    move();
  };
}

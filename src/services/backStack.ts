/**
 * The browser's Back, one step at a time: first the surface on top (what Escape would close), then
 * the page before.
 *
 * The app only says where it is (`goTo`, `pushSurface`), and the history is brought in line a
 * moment later. A menu that closes as it opens a deck is then one change, not an entry taken back
 * while another is being added.
 */
interface HistoryEntry {
  /** How many open surfaces this entry stands for; the page itself is 0. */
  surface?: number;
  /** The page this one was opened from. */
  from?: string;
}

type RouteListener = (route: string, previous: string) => void;

const surfaces: { close: () => void }[] = [];
const listeners = new Set<RouteListener>();
let route = window.location.hash;
let replacesPage = false;
let isTravelling = false;
let waiting: ReturnType<typeof setTimeout> | undefined;

// Each page keeps its own scroll, and closing a sheet must not move the one under it.
window.history.scrollRestoration = 'manual';

const entry = (): HistoryEntry => (window.history.state as HistoryEntry | null) ?? {};

function travel(steps: number) {
  isTravelling = true;
  window.history.go(steps);
}

function settle() {
  if (isTravelling) return;
  const { surface = 0, from } = entry();
  const shown = window.location.hash;

  if (shown !== route) {
    if (surface > 0) return travel(-surface);
    // Up a level (editor, deck, list): back to that page when it is the one before, or in this
    // one's place, so Back never returns to what was just closed.
    const goesUp = shown.startsWith(`${route}/`);
    if (goesUp && from === route) return travel(-1);
    if (goesUp || replacesPage) window.history.replaceState({ from } satisfies HistoryEntry, '', route);
    else window.history.pushState({ from: shown } satisfies HistoryEntry, '', route);
    replacesPage = false;
    return settle();
  }

  replacesPage = false;
  if (surface > surfaces.length) return travel(surfaces.length - surface);
  for (let next = surface + 1; next <= surfaces.length; next += 1) {
    window.history.pushState({ surface: next, from } satisfies HistoryEntry, '');
  }
}

function settleSoon() {
  clearTimeout(waiting);
  waiting = setTimeout(settle, 0);
}

window.addEventListener('popstate', () => {
  if (isTravelling) {
    isTravelling = false;
    settle();
    return;
  }
  const { surface = 0 } = entry();
  while (surfaces.length > surface) surfaces.pop()?.close();
  if (window.location.hash !== route) {
    const previous = route;
    route = window.location.hash;
    [...listeners].forEach((listener) => listener(route, previous));
  }
  settleSoon();
});

/** While a surface is open, Back closes it. Returns the undo, for when it closes some other way. */
export function pushSurface(close: () => void): () => void {
  const surface = { close };
  surfaces.push(surface);
  settleSoon();
  return () => {
    const at = surfaces.indexOf(surface);
    if (at === -1) return;
    surfaces.splice(at, 1);
    settleSoon();
  };
}

/** The app moved to this page. `replace` when the page before it was only a way in. */
export function goTo(next: string, { replace = false } = {}) {
  if (next === route) return;
  route = next;
  replacesPage = replace;
  settleSoon();
}

export const currentRoute = (): string => route;

/** Called when Back or Forward changes the page, never for the app's own `goTo`. */
export function listenToRoutes(listener: RouteListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// A reload with a surface open lands on that surface's entry, with nothing open.
settleSoon();

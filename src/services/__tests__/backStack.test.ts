import { beforeEach, describe, expect, it, vi } from 'vitest';
import { currentRoute, goTo, listenToRoutes, pushSurface } from '../backStack';

/**
 * Turns of the timer queue, not a span of time: the settling and jsdom's history traversal are
 * chains of zero timers, and on a busy machine one long wait could end before them.
 */
const settled = async () => {
  for (let turn = 0; turn < 20; turn += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

const back = async () => {
  window.history.back();
  await settled();
};

/** Every test starts on a page of its own, so the entries of the last one are out of the way. */
let page = 0;
beforeEach(async () => {
  page += 1;
  goTo(`#start${page}`);
  await settled();
});

describe('Back closes what is on top first', () => {
  it('closes one surface at a time, and only then leaves the page', async () => {
    const closeSheet = vi.fn();
    const closeMenu = vi.fn();
    const onRoute = vi.fn();
    const stop = listenToRoutes(onRoute);
    goTo('#decks');
    await settled();
    pushSurface(closeSheet);
    pushSurface(closeMenu);
    await settled();

    await back();
    expect(closeMenu).toHaveBeenCalledTimes(1);
    expect(closeSheet).not.toHaveBeenCalled();

    await back();
    expect(closeSheet).toHaveBeenCalledTimes(1);
    expect(onRoute).not.toHaveBeenCalled();

    await back();
    expect(onRoute).toHaveBeenCalledWith(`#start${page}`, '#decks');
    stop();
  });

  it('leaves no dead step behind a surface closed by its own button', async () => {
    goTo('#decks');
    await settled();
    const undo = pushSurface(vi.fn());
    await settled();
    undo();
    await settled();

    await back();
    expect(window.location.hash).toBe(`#start${page}`);
  });

  // React's StrictMode mounts, unmounts and mounts again; a menu item that opens a dialog closes
  // one surface and opens another in the same tick.
  it('counts a surface that is swapped for another as one step', async () => {
    const close = vi.fn();
    pushSurface(vi.fn())();
    pushSurface(close);
    await settled();
    const entries = window.history.length;

    await back();
    expect(close).toHaveBeenCalledTimes(1);
    expect(window.location.hash).toBe(`#start${page}`);
    expect(window.history.length).toBe(entries);
  });
});

describe('addresses', () => {
  it('keeps the new page when the surface that opened it closes at the same time', async () => {
    const undo = pushSurface(vi.fn());
    await settled();
    goTo('#decks/a');
    undo();
    await settled();
    expect(window.location.hash).toBe('#decks/a');

    await back();
    expect(window.location.hash).toBe(`#start${page}`);
  });

  it('goes up to the page right behind instead of stacking it again', async () => {
    for (const route of ['#decks', '#decks/a', '#decks/a/edit', '#decks/a']) {
      goTo(route);
      await settled();
    }
    expect(window.location.hash).toBe('#decks/a');

    await back();
    expect(window.location.hash).toBe('#decks');
    await back();
    expect(window.location.hash).toBe(`#start${page}`);
  });

  it('puts the deck in the place of an editor opened straight from the list', async () => {
    for (const route of ['#decks', '#decks/a/edit', '#decks/a']) {
      goTo(route);
      await settled();
    }

    await back();
    expect(window.location.hash).toBe('#decks');
  });

  it('replaces the way in when asked to', async () => {
    goTo('#decks');
    await settled();
    goTo('#decks/a', { replace: true });
    await settled();

    await back();
    expect(window.location.hash).toBe(`#start${page}`);
    expect(currentRoute()).toBe(`#start${page}`);
  });
});

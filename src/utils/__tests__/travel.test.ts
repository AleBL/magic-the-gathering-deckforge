import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { growCover, riffle, shelveCover } from '../travel';

const nameOf = (selector: string) => document.querySelector<HTMLElement>(selector)?.style.viewTransitionName ?? null;

describe('growCover', () => {
  let photographed: { before: string | null; after: string | null };
  const skip = vi.fn();

  beforeEach(() => {
    skip.mockClear();
    photographed = { before: null, after: null };
    document.body.insertAdjacentHTML('beforeend', '<div data-deck="a"><div class="deck-box-art"></div></div>');
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    document.startViewTransition = vi.fn((update: () => Promise<void>) => {
      photographed.before = nameOf('.deck-box-art');
      const updated = update().then(() => {
        photographed.after = nameOf('.deck-header-art');
      });
      return { ready: updated, finished: updated, skipTransition: skip };
    }) as unknown as typeof document.startViewTransition;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, 'startViewTransition');
    document.body.replaceChildren();
  });

  const showHeader = () => document.body.insertAdjacentHTML('beforeend', '<div class="deck-header-art"></div>');

  it("hands the cover's name to the open deck's header", async () => {
    growCover('a', showHeader);
    await vi.waitFor(() => expect(document.documentElement.dataset.travel).toBeUndefined());

    expect(photographed).toEqual({ before: 'deck-cover', after: 'deck-cover' });
    expect(nameOf('.deck-box-art')).toBe('');
  });

  it('ends at a press, which the page would not take meanwhile', async () => {
    growCover('a', showHeader);
    window.dispatchEvent(new Event('pointerdown'));
    expect(skip).toHaveBeenCalledTimes(1);

    await vi.waitFor(() => expect(document.documentElement.dataset.travel).toBeUndefined());
    window.dispatchEvent(new Event('pointerdown'));
    expect(skip).toHaveBeenCalledTimes(1);
  });

  it('takes the name back from the deck that was open, which would share it', () => {
    showHeader();
    document.querySelector<HTMLElement>('.deck-header-art')!.style.viewTransitionName = 'deck-cover';
    document.startViewTransition = vi.fn(() => {
      photographed.after = nameOf('.deck-header-art');
      return { ready: Promise.resolve(), finished: Promise.resolve(), skipTransition: skip };
    }) as unknown as typeof document.startViewTransition;
    growCover('a', () => {});
    expect(photographed.after).toBe('');
  });

  it('only opens the deck under a dialog that stays open', () => {
    document.body.insertAdjacentHTML('beforeend', '<div aria-modal="true"></div>');
    const open = vi.fn();
    growCover('a', open);
    expect(open).toHaveBeenCalledTimes(1);
    expect(document.startViewTransition).not.toHaveBeenCalled();
  });

  it('folds the open page into its place in the list and leaves no name behind', async () => {
    document.body.insertAdjacentHTML('beforeend', '<div class="pane"><div class="deck-preview-section"></div></div>');
    let atClose: string | null = null;
    shelveCover('a', () => {
      atClose = nameOf('.pane');
      document.querySelector('.deck-preview-section')?.remove();
    });
    await vi.waitFor(() => expect(document.documentElement.dataset.travel).toBeUndefined());

    expect(document.startViewTransition).toHaveBeenCalledTimes(1);
    expect(atClose).toBe('deck-cover');
    expect(nameOf('.pane')).toBe('');
    expect(nameOf('.deck-box-art')).toBe('');
  });

  it('only closes the deck where the page cannot make the transition', () => {
    Reflect.deleteProperty(document, 'startViewTransition');
    showHeader();
    const close = vi.fn();
    shelveCover('a', close);
    expect(close).toHaveBeenCalledTimes(1);
    expect(nameOf('.deck-box-art')).toBe('');
  });
});

describe('riffle', () => {
  afterEach(() => {
    delete document.documentElement.dataset.visualEffects;
    document.body.replaceChildren();
  });

  it('shuffles over the table and puts the pile back, and never with the effects off', async () => {
    Element.prototype.animate = vi.fn(() => ({ finished: Promise.resolve() })) as unknown as Element['animate'];
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div class="modal-overlay"><div class="playtest-library"></div></div>'
    );
    const library = document.querySelector<HTMLElement>('.playtest-library')!;
    document.documentElement.dataset.visualEffects = 'off';
    riffle();
    expect(document.querySelector('.shuffle-show')).toBeNull();

    delete document.documentElement.dataset.visualEffects;
    riffle();
    riffle();
    expect(document.querySelectorAll('.shuffle-show')).toHaveLength(1);
    expect(library.dataset.away).toBe('');
    await vi.waitFor(() => expect(document.querySelector('.shuffle-show')).toBeNull());
    expect(library.dataset.away).toBeUndefined();
    Reflect.deleteProperty(Element.prototype, 'animate');
  });
});

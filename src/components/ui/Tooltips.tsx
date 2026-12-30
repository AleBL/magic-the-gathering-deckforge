import { useEffect, useRef, useState } from 'react';

const DELAY_MS = 350;
/** Between two neighbours the second name comes at once. */
const LINGER_MS = 400;
const EDGE = 8;

interface Tip {
  text: string;
  keys?: string;
  anchor: DOMRect;
}

/** "Draw (D)": the key in brackets is drawn as a key. */
const SHORTCUT = /^(.*\S)\s+\(((?:Ctrl\+)?[A-Z0-9?]|Esc|Enter)\)$/;

/** Named by a label, by another element or by its picture. */
const hasOwnName = (el: HTMLElement) =>
  el.matches('[aria-labelledby], :has([alt]:not([alt=""]))') || Boolean((el as HTMLInputElement).labels?.length);

/**
 * Every `title` in the app, drawn by the app: the browser's own box is slow, tiny and never shown to a
 * keyboard. One listener for the page, so no button has to know about it.
 */
export function Tooltips() {
  const [tip, setTip] = useState<Tip | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let owner: HTMLElement | null = null;
    let held: string | null = null;
    let timer = 0;
    let hiddenAt = -Infinity;

    const hide = () => {
      window.clearTimeout(timer);
      if (!owner) return;
      // React wrote the title and may have written a new one since: only an empty one is ours.
      if (owner.dataset.title && !owner.title) owner.title = owner.dataset.title;
      delete owner.dataset.title;
      if (held) owner.removeAttribute(held);
      held = null;
      owner = null;
      setTip((shown) => {
        if (shown) hiddenAt = performance.now();
        return null;
      });
    };

    const show = (target: EventTarget | null, atOnce: boolean) => {
      const next = target instanceof Element ? target.closest<HTMLElement>('[title]') : null;
      if (next && next === owner) return;
      if (!next?.title) {
        if (!(target instanceof Node && owner?.contains(target))) hide();
        return;
      }
      hide();
      owner = next;
      const text = next.title;
      next.dataset.title = text;
      next.title = '';
      // What the title told a screen reader is still told while it is away.
      const name = next.getAttribute('aria-label') ?? next.textContent?.trim();
      if (name !== text) {
        held = name || hasOwnName(next) ? 'aria-description' : 'aria-label';
        next.setAttribute(held, text);
      }
      const [, label = text, keys] = SHORTCUT.exec(text) ?? [];
      const draw = () => {
        if (next.isConnected) setTip({ text: label, keys, anchor: next.getBoundingClientRect() });
      };
      if (atOnce || performance.now() - hiddenAt < LINGER_MS) draw();
      else timer = window.setTimeout(draw, DELAY_MS);
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') show(event.target, false);
    };
    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof Element && event.target.matches(':focus-visible')) show(event.target, true);
    };
    const events = ['pointerdown', 'keydown', 'wheel', 'blur'] as const;
    document.addEventListener('pointerover', onPointer);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', hide);
    for (const name of events) window.addEventListener(name, hide, { capture: true, passive: true });
    return () => {
      hide();
      document.removeEventListener('pointerover', onPointer);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', hide);
      for (const name of events) window.removeEventListener(name, hide, { capture: true });
    };
  }, []);

  // Over any window: the top layer is above them all. Placed once its size is known.
  useEffect(() => {
    const box = boxRef.current;
    if (!tip || !box) return;
    box.showPopover?.();
    const { width, height } = box.getBoundingClientRect();
    const middle = tip.anchor.left + tip.anchor.width / 2;
    const left = Math.min(Math.max(middle - width / 2, EDGE), window.innerWidth - width - EDGE);
    const below = tip.anchor.top - height - EDGE < EDGE;
    box.dataset.below = String(below);
    box.style.left = `${left}px`;
    box.style.top = `${below ? tip.anchor.bottom + EDGE : tip.anchor.top - height - EDGE}px`;
    box.style.setProperty('--tip-at', `${middle - left}px`);
  }, [tip]);

  return tip ? (
    <div ref={boxRef} popover="manual" className="tip" aria-hidden="true">
      {tip.text}
      {tip.keys ? <kbd>{tip.keys}</kbd> : null}
    </div>
  ) : null;
}

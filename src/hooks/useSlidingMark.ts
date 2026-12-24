import { useLayoutEffect, useRef, useState } from 'react';

interface Mark {
  x: number;
  width: number;
}

/**
 * The mark behind the chosen one of a row of options: placed over it and, by the stylesheet's
 * transition, slid to the next choice instead of blinking there. `value` and `layoutKey` say when
 * to measure again.
 */
export function useSlidingMark<E extends HTMLElement = HTMLDivElement>(
  selected: string,
  value: string,
  layoutKey: string | number = ''
) {
  const rootRef = useRef<E>(null);
  const [mark, setMark] = useState<Mark | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const place = () => {
      const chosen = root.querySelector<HTMLElement>(selected);
      const next = chosen ? { x: chosen.offsetLeft, width: chosen.offsetWidth } : null;
      setMark((current) => (current && next && current.x === next.x && current.width === next.width ? current : next));
    };
    place();
    // The labels' web font and a wrapping row both move the options after the first layout.
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(place);
    observer.observe(root);
    return () => observer.disconnect();
  }, [selected, value, layoutKey]);

  return { rootRef, mark: mark ? { width: mark.width, transform: `translateX(${mark.x}px)` } : null };
}

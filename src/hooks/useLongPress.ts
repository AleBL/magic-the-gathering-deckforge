import { MouseEvent, PointerEvent, useCallback, useEffect, useRef } from 'react';

/** How long a press has to rest before it counts as a long press. */
export const LONG_PRESS_MS = 500;

interface LongPressOptions {
  /** The pointers a long press listens to: touch only where the mouse has its own way (Shift). */
  readonly pointerTypes?: readonly string[];
}

/**
 * A press held for half a second does something more than a tap: Add puts a playset in the deck,
 * a life counter's half moves by five. Spread the returned handlers on the button, and call
 * `consumeLongPress()` first thing in its onClick: true when the press that ends in this click
 * already acted, so the click must not act again.
 */
export function useLongPress(onLongPress: () => void, { pointerTypes }: LongPressOptions = {}) {
  const timer = useRef<number | null>(null);
  const acted = useRef(false);
  const latest = useRef(onLongPress);
  latest.current = onLongPress;

  const cancel = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);

  useEffect(() => cancel, [cancel]);

  const onPointerDown = useCallback(
    (event: PointerEvent) => {
      if (pointerTypes && !pointerTypes.includes(event.pointerType)) return;
      acted.current = false;
      cancel();
      timer.current = window.setTimeout(() => {
        timer.current = null;
        acted.current = true;
        latest.current();
        navigator.vibrate?.(12);
      }, LONG_PRESS_MS);
    },
    [cancel, pointerTypes]
  );

  // A long press opens the system's menu on Android; here it is the gesture itself.
  const onContextMenu = useCallback((event: MouseEvent) => {
    if (acted.current || timer.current !== null) event.preventDefault();
  }, []);

  const consumeLongPress = useCallback(() => {
    const was = acted.current;
    acted.current = false;
    return was;
  }, []);

  return {
    handlers: { onPointerDown, onPointerUp: cancel, onPointerLeave: cancel, onPointerCancel: cancel, onContextMenu },
    consumeLongPress
  };
}

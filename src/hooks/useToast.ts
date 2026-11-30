import { useState, useEffect, useCallback, useRef } from 'react';
import { TOAST_DURATION_MS } from '../constants';
import { ShowToastFn, ToastItem } from '../types/Toast';

/** More than this and the stack covers the page it is reporting on. */
const MAX_TOASTS = 3;

let nextToastId = 1;

/**
 * In-app toasts, stacked: a new one no longer wipes the one before it, so an Undo stays
 * reachable while other messages arrive. A toast passed a `key` replaces the visible one with
 * that key instead, for a message that updates (adding several copies, removing a whole row).
 *
 * No OS notifications: the user is looking at the app when it confirms an action, and a
 * permission prompt on the first add to a deck was an interruption with nothing to gain.
 */
export default function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismissToast = useCallback((id: number) => {
    setToasts((list) => list.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const showToast = useCallback<ShowToastFn>(
    (text, variant = 'success', action, options) => {
      const id = nextToastId++;
      const key = options?.key;
      setToasts((list) => {
        const kept = key ? list.filter((toast) => toast.key !== key) : list;
        return [...kept, { id, message: text, variant, action, key }].slice(-MAX_TOASTS);
      });
      // An Undo needs time to read and reach, so its toast stays twice as long.
      const duration = action ? TOAST_DURATION_MS * 2 : TOAST_DURATION_MS;
      timers.current.set(
        id,
        setTimeout(() => dismissToast(id), duration)
      );
    },
    [dismissToast]
  );

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  return { toasts, showToast, dismissToast };
}

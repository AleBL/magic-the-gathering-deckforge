import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

export interface AnimatedEntry<T> {
  key: string;
  item: T;
  isLeaving: boolean;
  /** Arrived after the list first rendered: a card just added, not one the deck opened with. */
  isEntering: boolean;
}

/**
 * Holds items that just left `items` for `exitMs` (isLeaving: true) so a row can animate out
 * instead of the list flickering; reduced-motion users skip the hold. One instance per
 * rendered list: calling it inside a `.map()` would make the number of hook calls vary.
 */
export function useAnimatedList<T>(items: T[], getKey: (item: T) => string, exitMs = 200): AnimatedEntry<T>[] {
  const [entries, setEntries] = useState<AnimatedEntry<T>[]>(() =>
    items.map((item) => ({ key: getKey(item), item, isLeaving: false, isEntering: false }))
  );
  const prefersReducedMotion = usePrefersReducedMotion();
  const timeoutsRef = useRef<Map<string, number>>(new Map());

  // Through refs so an inline getKey does not retrigger the sync effect every render: it
  // used to re-run after its own setEntries, looping to "Maximum update depth exceeded".
  const getKeyRef = useRef(getKey);
  getKeyRef.current = getKey;
  const exitMsRef = useRef(exitMs);
  exitMsRef.current = exitMs;

  useEffect(() => {
    setEntries((current) => {
      const previous = new Map(current.map((entry) => [entry.key, entry]));
      const timeouts = timeoutsRef.current;

      // The order is the order of `items`. Walking the current entries instead kept every row
      // where it first appeared, so changing the sort reordered nothing: the keys were all the
      // same, only their order had changed.
      const next: AnimatedEntry<T>[] = items.map((item) => {
        const key = getKeyRef.current(item);
        const entry = previous.get(key);
        if (entry?.isLeaving) {
          // Back before its exit finished: its timer would drop it again.
          window.clearTimeout(timeouts.get(key));
          timeouts.delete(key);
        }
        if (entry && entry.item === item && !entry.isLeaving) return entry;
        // A key seen before keeps its "entering" mark only while it is the same arrival.
        return { key, item, isLeaving: false, isEntering: entry ? entry.isEntering && !entry.isLeaving : true };
      });
      const present = new Set(next.map((entry) => entry.key));

      // A row on its way out stays where it was, after the row that preceded it.
      current.forEach((entry, index) => {
        if (present.has(entry.key)) return;
        if (!entry.isLeaving && prefersReducedMotion) return;

        let leaving = entry;
        if (!entry.isLeaving) {
          leaving = { ...entry, isLeaving: true };
          const timeoutId = window.setTimeout(() => {
            setEntries((curr) => curr.filter((e) => !(e.key === entry.key && e.isLeaving)));
            timeouts.delete(entry.key);
          }, exitMsRef.current);
          timeouts.set(entry.key, timeoutId);
        }

        let insertAt = 0;
        for (let before = index - 1; before >= 0; before -= 1) {
          const at = next.findIndex((candidate) => candidate.key === current[before].key);
          if (at !== -1) {
            insertAt = at + 1;
            break;
          }
        }
        next.splice(insertAt, 0, leaving);
        present.add(entry.key);
      });

      // Same reference when nothing changed, since `items` is often rebuilt every render.
      const changed = next.length !== current.length || next.some((entry, index) => entry !== current[index]);
      return changed ? next : current;
    });
  }, [items, prefersReducedMotion]);

  useEffect(() => {
    const timeouts = timeoutsRef.current;
    return () => {
      timeouts.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  return entries;
}

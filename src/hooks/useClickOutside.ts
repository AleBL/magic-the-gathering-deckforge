import { RefObject, useEffect, useEffectEvent } from 'react';

/** While `active`, runs `onOutside` for a press that lands outside every given element. */
export function useClickOutside(onOutside: () => void, active: boolean, ...refs: RefObject<HTMLElement | null>[]) {
  const onPointerDown = useEffectEvent((event: PointerEvent) => {
    if (!refs.some((ref) => ref.current?.contains(event.target as Node))) onOutside();
  });

  useEffect(() => {
    if (!active) return undefined;
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [active]);
}

import { useRef, useState } from 'react';
import { useEscapeKey } from './useEscapeKey';
import { useClickOutside } from './useClickOutside';

/**
 * Whether a deck note shows its list. In the cover's header the list floats over the page, so a
 * press elsewhere or Escape closes it; in the page's flow it stays until it is closed.
 */
export function useNoteList<T extends HTMLElement>() {
  const noteRef = useRef<T>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isFloating, setIsFloating] = useState(false);

  const toggle = () => {
    setIsFloating(Boolean(noteRef.current?.closest('.deck-header-id')));
    setIsOpen(!isOpen);
  };

  const close = () => setIsOpen(false);
  useEscapeKey(close, isOpen && isFloating);
  useClickOutside(close, isOpen && isFloating, noteRef);

  // Afloat it scrolls on its own, so the keyboard has to be able to stop on it.
  return { noteRef, isOpen, toggle, listTabIndex: isFloating ? 0 : undefined };
}

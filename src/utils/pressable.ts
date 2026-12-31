import type { KeyboardEvent } from 'react';

/** Makes an element that cannot be a <button> (one that is dragged, or holds buttons) act as one. */
export const pressable = (onPress: () => void) => ({
  role: 'button',
  tabIndex: 0,
  onClick: onPress,
  onKeyDown: (event: KeyboardEvent) => {
    // A button inside it answers its own keys.
    if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    onPress();
  }
});

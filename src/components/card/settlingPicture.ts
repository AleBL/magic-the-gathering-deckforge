import type { SyntheticEvent } from 'react';

const settle = (event: SyntheticEvent<HTMLImageElement>) => event.currentTarget.setAttribute('data-loaded', '');

/**
 * For a card's picture in a grid: it settles into place once it has loaded (`.card-arrives`). One
 * that fails settles too, so its name shows in its place.
 */
export const settlingPicture = { 'data-settles': '', onLoad: settle, onError: settle };

import { expect, it } from 'vitest';
import { basicLandCards } from '../basicLands';

it('makes one card for each copy, colorless for Wastes', () => {
  const lands = basicLandCards({ Forest: 2, Island: 0, Wastes: 1 });

  expect(lands.map(({ name }) => name)).toEqual(['Forest', 'Forest', 'Wastes']);
  expect(lands.map(({ color_identity }) => color_identity)).toEqual([['G'], ['G'], []]);
});

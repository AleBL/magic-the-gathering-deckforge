import { expect, it } from 'vitest';
import { makeCard } from '../../test/factories';
import { byCollectorNumber } from '../collectorNumber';

it('files collector numbers by value, letters after their number', () => {
  const cards = ['10', '2', '123a', '1', undefined, '123'].map((collector_number) => makeCard({ collector_number }));
  expect(cards.sort(byCollectorNumber).map((card) => card.collector_number)).toEqual([
    undefined,
    '1',
    '2',
    '10',
    '123',
    '123a'
  ]);
});

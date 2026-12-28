import { describe, expect, it } from 'vitest';
import { parseQuickAdd } from '../quickAddParse';

describe('parseQuickAdd', () => {
  it('reads one printing per line by set code and collector number', () => {
    const { rows, invalid } = parseQuickAdd('mh3 123\nMKM 45a');
    expect(invalid).toEqual([]);
    expect(rows).toEqual([
      { name: 'MH3 123', set: 'mh3', collectorNumber: '123', quantity: 1, wishlist: false },
      { name: 'MKM 45a', set: 'mkm', collectorNumber: '45a', quantity: 1, wishlist: false }
    ]);
  });

  it('takes a count before or after the printing', () => {
    const quantities = parseQuickAdd('4 mh3 1\n3x mh3 2\nmh3 3 x2\nmh3 4 5').rows.map((row) => row.quantity);
    expect(quantities).toEqual([4, 3, 2, 5]);
  });

  it('reads numbers with a prefix, in the case Scryfall uses', () => {
    const numbers = parseQuickAdd('tdd1 t3\nplst a25-141\npwcs 2022-2\nymid A-12\nplst jud-78†\nwc02 bk137').rows;
    expect(numbers.map((row) => row.collectorNumber)).toEqual(['T3', 'A25-141', '2022-2', 'A-12', 'JUD-78†', 'bk137']);
  });

  it('does not take a count for a set code or a number', () => {
    expect(parseQuickAdd('30 mh3\nmh3 x4\n30 mh3 x4').invalid).toEqual(['30 mh3', 'mh3 x4', '30 mh3 x4']);
  });

  it('skips blank lines and echoes lines it cannot read', () => {
    const { rows, invalid } = parseQuickAdd('\n  \nLightning Bolt\nmh3 7\n');
    expect(rows).toHaveLength(1);
    expect(invalid).toEqual(['Lightning Bolt']);
  });
});

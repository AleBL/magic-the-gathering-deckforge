import { describe, expect, it } from 'vitest';
import { chunksOf } from '../chunksOf';

describe('chunksOf', () => {
  it('cuts a list into runs of the given size, the last one shorter', () => {
    expect(chunksOf([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
    expect(chunksOf([1, 2], 2)).toEqual([[1, 2]]);
  });

  it('gives no runs for an empty list', () => {
    expect(chunksOf([], 9)).toEqual([]);
  });
});

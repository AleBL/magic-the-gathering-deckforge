import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPacer, searchLine, takeTurn } from '../scryfallPacing';

describe('the line every search stands in', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('is one line for the whole app unless a test asks for its own', () => {
    expect(createPacer()).toBe(searchLine);
    expect(createPacer({ requestGapMs: 0 })).not.toBe(searchLine);
  });

  it('gives turns half a second apart, in the order they were asked for', async () => {
    const line = createPacer({});
    const start = Date.now();
    const turns: [string, number][] = [];
    for (const name of ['a', 'b', 'c']) void takeTurn(line).then(() => turns.push([name, Date.now() - start]));

    await vi.advanceTimersByTimeAsync(2000);

    expect(turns).toEqual([
      ['a', 0],
      ['b', 500],
      ['c', 1000]
    ]);
  });

  it('lets an abandoned request give its turn up without holding the next one', async () => {
    const line = createPacer({});
    const start = Date.now();
    let isAbandoned = false;
    const second: boolean[] = [];
    const third: number[] = [];
    void takeTurn(line);
    void takeTurn(line, () => isAbandoned).then((isOurs) => second.push(isOurs));
    void takeTurn(line).then(() => third.push(Date.now() - start));

    await vi.advanceTimersByTimeAsync(200);
    isAbandoned = true;
    await vi.advanceTimersByTimeAsync(2000);

    expect(second).toEqual([false]);
    expect(third).toEqual([500]);
  });
});

import { describe, expect, it } from 'vitest';
import { deckIdOfRoute, deckRoute, tabOfRoute } from '../routes';

describe('routes', () => {
  it('reads back the deck an address names', () => {
    expect(deckIdOfRoute(deckRoute('a/b c'))).toBe('a/b c');
    expect(deckIdOfRoute(deckRoute('a', true))).toBe('a');
  });

  it('opens a page for any address, however it was typed', () => {
    expect(tabOfRoute('')).toBe('search');
    expect(tabOfRoute('#decksomething')).toBe('search');
    expect(tabOfRoute(deckRoute('a', true))).toBe('deck');
    expect(deckIdOfRoute('#decks')).toBeNull();
    expect(deckIdOfRoute('#decks/%E0%A4%A')).toBeNull();
    expect(deckIdOfRoute('#collection/x')).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { deckCount } from '../deckCount';
import type { Deck } from '../../../types/Deck';

const t = ((key: string, values: object) => `${key} ${JSON.stringify(values)}`) as unknown as TFunction;
const deck = (main: number, side = 0, format = 'modern') =>
  ({
    format,
    cards: [
      ...Array.from({ length: main }, () => ({ zone: 'main' })),
      ...Array.from({ length: side }, () => ({ zone: 'sideboard' }))
    ]
  }) as unknown as Deck;

describe('deckCount', () => {
  it('says how far a short deck is from its format, by its main deck alone', () => {
    expect(deckCount(deck(36, 15), t)).toBe('deck.countOf {"count":36,"size":60}');
    expect(deckCount(deck(38, 0, 'commander'), t)).toBe('deck.countOf {"count":38,"size":100}');
  });

  it('gives a complete deck its whole count', () => {
    expect(deckCount(deck(60, 15), t)).toBe('75');
  });
});

import { describe, expect, it } from 'vitest';
import { cardWithFace, englishCardName, facePrintedText, localizedCardName } from '../cardFaces';
import { makeCard } from '../../test/factories';

// As Scryfall sends the Portuguese printing: the whole card's name and type on each half.
const split = {
  ...makeCard({ name: 'Expansion // Explosion' }),
  printed_name: undefined,
  card_faces: [
    {
      name: 'Expansion',
      printed_name: 'Expansão // Explosão',
      type_line: 'Instant',
      printed_type_line: 'Mágica Instantânea // Mágica Instantânea'
    },
    {
      name: 'Explosion',
      printed_name: 'Expansão // Explosão',
      type_line: 'Instant',
      printed_type_line: 'Mágica Instantânea // Mágica Instantânea'
    }
  ]
} as unknown as ReturnType<typeof makeCard>;

describe('localized names of a split card', () => {
  it('gives each half its own name and type', () => {
    expect(split.card_faces!.map(facePrintedText)).toEqual([
      { printed_name: 'Expansão', printed_type_line: 'Mágica Instantânea' },
      { printed_name: 'Explosão', printed_type_line: 'Mágica Instantânea' }
    ]);
    expect(cardWithFace(split, 1).printed_name).toBe('Explosão');
  });

  it('names the whole card once', () => {
    expect(localizedCardName(split)).toBe('Expansão // Explosão');
  });

  it('gives the English name only beside another one', () => {
    expect(englishCardName(split)).toBe('Expansion // Explosion');
    expect(englishCardName(cardWithFace(split, 1))).toBe('Explosion');
    expect(englishCardName(makeCard({ name: 'Shock', printed_name: 'Shock' }))).toBeNull();
  });

  it('leaves faces that already carry their own name alone', () => {
    const [front, back] = [
      { ...split.card_faces![0], printed_name: 'Esika, Deusa da Árvore', printed_type_line: undefined },
      { ...split.card_faces![1], printed_name: 'A Ponte Prismática', printed_type_line: undefined }
    ];
    expect(facePrintedText(front, 0).printed_name).toBe('Esika, Deusa da Árvore');
    expect(facePrintedText(back, 1).printed_name).toBe('A Ponte Prismática');
    expect(facePrintedText(back, 1).printed_type_line).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import { availableMana, canCast, canPay, coversPips } from '../availableMana';
import { makeCard } from '../../test/factories';
import type { Card } from '../../types/Card';
import type { PlaytestCard } from '../../types/Playtest';

const onTable = (card: Partial<Card>, state: Partial<PlaytestCard> = {}) =>
  ({ id: 'p', isTapped: false, isFaceDown: false, ...state, card: makeCard(card) }) as PlaytestCard;
const land = (...colors: string[]) => onTable({ type_line: 'Land', produced_mana: colors });

describe('availableMana', () => {
  it('counts untapped lands and mana artifacts, each with the colors it can make', () => {
    const table = [
      onTable({ type_line: 'Basic Land — Forest', produced_mana: undefined }),
      land('U', 'R'),
      onTable({ type_line: 'Artifact', oracle_text: '{T}: Add {C}{C}.', produced_mana: ['C'] }),
      onTable({ type_line: 'Artifact', produced_mana: undefined })
    ];
    expect(availableMana(table)).toEqual([['G'], ['U', 'R'], ['C'], ['C']]);
  });

  it('leaves out what is tapped, face down or a creature', () => {
    const table = [
      onTable({ type_line: 'Basic Land — Forest' }, { isTapped: true }),
      onTable({ type_line: 'Basic Land — Forest' }, { isFaceDown: true }),
      onTable({ type_line: 'Creature — Elf Druid', produced_mana: ['G'] })
    ];
    expect(availableMana(table)).toEqual([]);
  });
});

describe('canPay', () => {
  it('needs enough mana and the right colors', () => {
    expect(canPay('{1}{G}', [['G'], ['R']])).toBe(true);
    expect(canPay('{1}{G}', [['G']])).toBe(false);
    expect(canPay('{G}{G}', [['G'], ['R']])).toBe(false);
    expect(canPay('{0}', [])).toBe(true);
  });

  it('moves a dual land to the color nothing else makes', () => {
    expect(canPay('{U}{R}', [['U', 'R'], ['U']])).toBe(true);
    expect(canPay('{U}{R}{G}', [['U', 'R'], ['U', 'G'], ['U']])).toBe(true);
  });

  it('pays a hybrid symbol with either color, X with nothing and a Phyrexian symbol with life', () => {
    expect(canPay('{G/W}', [['W']])).toBe(true);
    expect(canPay('{X}{R}', [['R']])).toBe(true);
    expect(canPay('{B/P}{1}', [['G']])).toBe(true);
  });
});

describe('canCast', () => {
  it('asks for one castable face, and never marks a land', () => {
    expect(canCast(makeCard({ mana_cost: '{4}{R} // {R}' }), [['R']])).toBe(true);
    const faces = [{ mana_cost: '{3}{G}' }, { mana_cost: '' }] as Card['card_faces'];
    expect(canCast(makeCard({ mana_cost: undefined, card_faces: faces }), [['G']])).toBe(false);
    expect(canCast(makeCard({ type_line: 'Land', mana_cost: '' }), [['G']])).toBe(false);
  });
});

describe('coversPips', () => {
  it('finds the one way to share the lands out', () => {
    // Taking the first land that fits each symbol spends the Island on {W/U} and leaves {U} unpaid.
    expect(coversPips([['W', 'U'], ['U']], [['U'], ['W']])).toBe(true);
    expect(coversPips([['U'], ['U']], [['U'], ['W']])).toBe(false);
  });
});

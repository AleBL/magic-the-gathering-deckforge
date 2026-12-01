import { describe, expect, it } from 'vitest';
import { Card } from '../../types/Card';
import { withDeckEntryIds, withPrintingIds } from '../deckEntry';

const PRINTING = '3c0f5411-1940-410f-96ce-6f92513f753a';
const SUFFIX = '17b53500-4b4e-4bf5-8406-db4ab1bd1495';

const card = (fields: Partial<Card>): Card => ({ name: 'Goblin Guide', ...fields }) as Card;

describe('withPrintingIds', () => {
  it('splits an id an old import suffixed back into the printing id', () => {
    const [repaired] = withPrintingIds([card({ id: `${PRINTING}-${SUFFIX}` })]);

    expect(repaired.id).toBe(PRINTING);
    // The old id was unique per copy, which is what an entry id is for.
    expect(repaired.instanceId).toBe(`${PRINTING}-${SUFFIX}`);
  });

  it('keeps an entry id the card already has', () => {
    const [repaired] = withPrintingIds([card({ id: `${PRINTING}-${SUFFIX}`, instanceId: 'entry-1' })]);

    expect(repaired).toMatchObject({ id: PRINTING, instanceId: 'entry-1' });
  });

  it('returns the same array when no id needs repair', () => {
    const cards = [card({ id: PRINTING }), card({ id: 'token-treasure' })];

    expect(withPrintingIds(cards)).toBe(cards);
  });

  it('leaves ids that only look similar alone', () => {
    const cards = [card({ id: `${PRINTING}-extra` }), card({ id: `${PRINTING}-${SUFFIX}` })];

    expect(withPrintingIds(cards).map((c) => c.id)).toEqual([`${PRINTING}-extra`, PRINTING]);
  });
});

describe('withDeckEntryIds', () => {
  it('repairs suffixed ids so imported copies group under one printing', () => {
    const cards = withDeckEntryIds([
      card({ id: `${PRINTING}-${SUFFIX}` }),
      card({ id: `${PRINTING}-bd98702b-9f3d-4fb8-881c-fa0bd4a46bd5` })
    ]);

    expect(cards.map((c) => c.id)).toEqual([PRINTING, PRINTING]);
    expect(cards[0].instanceId).not.toBe(cards[1].instanceId);
  });
});

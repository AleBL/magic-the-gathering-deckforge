import { describe, expect, it } from 'vitest';
import { CHECK_LIST_KEYS, cardFormatStatus, copyLimit, validateDeck } from '../deckValidator';
import { DeckFormatType, DeckZone } from '../../types/enums';
import { makeCard } from '../../test/factories';
import { Card } from '../../types/Card';
import i18n from '../../plugins/i18n';

const copies = (n: number, overrides: Partial<Card> = {}): Card[] =>
  Array.from({ length: n }, () => makeCard(overrides));

// Distinct-named cards, so the only rule under test is the one being asserted
// (not an accidental 4-copy violation from repeated filler names).
const uniqueCards = (n: number, overrides: Partial<Card> = {}): Card[] =>
  Array.from({ length: n }, (_, i) => makeCard({ ...overrides, name: `Unique ${i}` }));

const errorKeys = (cards: Card[], format: Parameters<typeof validateDeck>[1]) =>
  validateDeck(cards, format).errors.map((e) => e.key);

// Regression guard. These paths were wrong from the commit that introduced them
// ('partnerCheckList' instead of 'validation.partnerCheckList'), and because
// getResource returns undefined for a miss, every Commander eligibility and
// partnership check silently evaluated to false. Nothing else fails when they
// break, so assert the lookups resolve.
describe('commander rule phrase lists', () => {
  const languages = ['en', 'pt', 'es'] as const;

  it.each(Object.entries(CHECK_LIST_KEYS))('resolves %s in every language', (_name, key) => {
    for (const lng of languages) {
      const value = i18n.getResource(lng, 'translations', key);
      expect(typeof value === 'string' && value.length > 0, `${key} missing for "${lng}"`).toBe(true);
    }
  });
});

describe('validateDeck', () => {
  it('flags an empty deck as invalid', () => {
    const result = validateDeck([], DeckFormatType.STANDARD);
    expect(result.isValid).toBe(false);
    expect(result.errors.map((e) => e.key)).toEqual(['validationEmptyDeck']);
  });

  it('treats any non-empty freeform deck as valid', () => {
    const result = validateDeck(copies(3), DeckFormatType.FREEFORM);
    expect(result).toEqual({ isValid: true, errors: [] });
  });

  it('requires the minimum deck size for constructed formats', () => {
    const keys = errorKeys(copies(10, { name: 'Distinct', rarity: 'common' }), DeckFormatType.STANDARD);
    expect(keys).toContain('validationMinCards');
  });

  it('rejects more than four copies of a non-basic card in Standard', () => {
    const deck = [...copies(5, { name: 'Lightning Bolt' }), ...copies(55, { name: 'Filler' })];
    const errors = validateDeck(deck, DeckFormatType.STANDARD).errors;
    const maxCopies = errors.find((e) => e.key === 'validationMaxCopies');
    expect(maxCopies?.params).toMatchObject({ name: 'Lightning Bolt', count: 5, max: 4 });
  });

  it('exempts basic lands from the four-copy limit', () => {
    const deck = [
      ...copies(20, { name: 'Mountain', type_line: 'Basic Land — Mountain' }),
      ...uniqueCards(40, { rarity: 'common' })
    ];
    const keys = errorKeys(deck, DeckFormatType.STANDARD);
    expect(keys).not.toContain('validationMaxCopies');
  });

  it('requires exactly 100 cards for Commander', () => {
    const commander = makeCard({ name: 'Cmd', isCommander: true });
    const keys = errorKeys([commander, ...copies(50, { name: 'X' })], DeckFormatType.COMMANDER);
    expect(keys).toContain('validationCommanderExactCards');
  });

  it('enforces the Commander singleton rule for non-basic cards', () => {
    const commander = makeCard({ name: 'Cmd', isCommander: true });
    const distinctDeck = [commander, ...copies(2, { name: 'Sol Ring' })];
    const singleton = validateDeck(distinctDeck, DeckFormatType.COMMANDER).errors.find(
      (e) => e.key === 'validationCommanderSingleton'
    );
    expect(singleton?.params).toMatchObject({ name: 'Sol Ring', count: 2 });
  });

  it('reports a missing Commander', () => {
    const keys = errorKeys(copies(100, { name: 'Filler' }), DeckFormatType.COMMANDER);
    expect(keys).toContain('validationCommanderNoCommander');
  });

  it('flags non-common cards in Pauper', () => {
    const deck = [makeCard({ name: 'Fancy', rarity: 'rare' }), ...copies(59, { name: 'Cheap', rarity: 'common' })];
    const pauper = validateDeck(deck, DeckFormatType.PAUPER).errors.find(
      (e) => e.key === 'validationPauperCommonsOnly'
    );
    expect(pauper?.params).toMatchObject({ list: 'Fancy' });
  });

  it('flags cards banned in the selected format via Scryfall legalities', () => {
    const banned = makeCard({
      name: 'Banned Card',
      rarity: 'common',
      legalities: {
        standard: 'banned',
        modern: 'legal',
        legacy: 'legal',
        commander: 'legal',
        pauper: 'legal',
        vintage: 'legal',
        pioneer: 'legal'
      }
    });
    const deck = [banned, ...copies(59, { name: 'Filler', rarity: 'common' })];
    const banlist = validateDeck(deck, DeckFormatType.STANDARD).errors.find((e) => e.key === 'validationBanlist');
    expect(banlist?.params).toMatchObject({ format: 'standard', list: 'Banned Card' });
  });

  it('fails a deck holding a card its format never allowed, not only a banned one', () => {
    const vortex = makeCard({
      name: 'Sulfuric Vortex',
      rarity: 'rare',
      legalities: {
        standard: 'not_legal',
        modern: 'not_legal',
        legacy: 'legal',
        commander: 'legal',
        pauper: 'not_legal',
        vintage: 'legal',
        pioneer: 'not_legal'
      }
    });
    const deck = [vortex, ...copies(59, { name: 'Filler', rarity: 'common' })];
    const result = validateDeck(deck, DeckFormatType.MODERN);
    expect(result.isValid).toBe(false);
    expect(result.errors.find((e) => e.key === 'validationNotLegal')?.params).toMatchObject({
      format: 'modern',
      list: 'Sulfuric Vortex'
    });
  });
});

// The partnership and colour-identity rules read their trigger phrases out of the
// i18n resources, so these fixtures spell the oracle text the way a real card does.
const legendaryCreature = (name: string, overrides: Partial<Card> = {}): Card =>
  makeCard({ name, type_line: 'Legendary Creature — Human', isCommander: true, ...overrides });

describe('validateDeck — Commander partnerships', () => {
  it('accepts two commanders that both have Partner', () => {
    const deck = [
      legendaryCreature('Partner A', { oracle_text: 'Partner (You can have two commanders if both have partner.)' }),
      legendaryCreature('Partner B', { oracle_text: 'Partner (You can have two commanders if both have partner.)' })
    ];
    expect(errorKeys(deck, DeckFormatType.COMMANDER)).not.toContain('validationCommanderInvalidPartnership');
  });

  it('accepts two commanders that both have Friends forever', () => {
    const deck = [
      legendaryCreature('Friend A', { oracle_text: 'Friends forever' }),
      legendaryCreature('Friend B', { oracle_text: 'Friends forever' })
    ];
    expect(errorKeys(deck, DeckFormatType.COMMANDER)).not.toContain('validationCommanderInvalidPartnership');
  });

  it("accepts a Doctor's companion beside a Doctor, and not beside another companion", () => {
    const companion = (name: string) => legendaryCreature(name, { oracle_text: "Doctor's companion" });
    const doctor = legendaryCreature('The Tenth Doctor', { type_line: 'Legendary Creature — Time Lord Doctor' });
    const problem = 'validationCommanderInvalidPartnership';
    expect(errorKeys([companion('Rose'), doctor], DeckFormatType.COMMANDER)).not.toContain(problem);
    expect(errorKeys([companion('Rose'), companion('Clara')], DeckFormatType.COMMANDER)).toContain(problem);
  });

  it('accepts a Choose a Background commander paired with a Background', () => {
    const deck = [
      legendaryCreature('Background Chooser', { oracle_text: 'Choose a Background' }),
      makeCard({
        name: 'Cultist of the Absolute',
        type_line: 'Legendary Enchantment — Background',
        isCommander: true
      })
    ];
    expect(errorKeys(deck, DeckFormatType.COMMANDER)).not.toContain('validationCommanderInvalidPartnership');
  });

  it('rejects two commanders with no partnership ability between them', () => {
    const deck = [legendaryCreature('Solo A'), legendaryCreature('Solo B')];
    expect(errorKeys(deck, DeckFormatType.COMMANDER)).toContain('validationCommanderInvalidPartnership');
  });

  it('rejects more than two commanders', () => {
    const deck = [legendaryCreature('A'), legendaryCreature('B'), legendaryCreature('C')];
    expect(errorKeys(deck, DeckFormatType.COMMANDER)).toContain('validationCommanderMaxTwo');
  });
});

describe('validateDeck — Commander eligibility', () => {
  it('rejects a commander that is not legendary', () => {
    const deck = [makeCard({ name: 'Grizzly Bears', type_line: 'Creature — Bear', isCommander: true })];
    const invalid = validateDeck(deck, DeckFormatType.COMMANDER).errors.find(
      (e) => e.key === 'validationCommanderInvalidCommander'
    );
    expect(invalid?.params).toMatchObject({ name: 'Grizzly Bears' });
  });

  it('accepts a planeswalker that says it can be your commander', () => {
    const deck = [
      makeCard({
        name: 'Freyalise, Llanowar S Fury',
        type_line: 'Legendary Planeswalker — Freyalise',
        oracle_text: 'Freyalise can be your commander.',
        isCommander: true
      })
    ];
    expect(errorKeys(deck, DeckFormatType.COMMANDER)).not.toContain('validationCommanderInvalidCommander');
  });

  it('rejects a planeswalker without the can-be-your-commander clause', () => {
    const deck = [
      makeCard({
        name: 'Jace, the Mind Sculptor',
        type_line: 'Legendary Planeswalker — Jace',
        oracle_text: 'Brainstorm.',
        isCommander: true
      })
    ];
    expect(errorKeys(deck, DeckFormatType.COMMANDER)).toContain('validationCommanderInvalidCommander');
  });
});

describe('validateDeck — Commander colour identity', () => {
  it('flags cards outside the commander colour identity', () => {
    const deck = [
      legendaryCreature('Mono White Cmd', { color_identity: ['W'] }),
      makeCard({ name: 'Counterspell', color_identity: ['U'] })
    ];
    const identity = validateDeck(deck, DeckFormatType.COMMANDER).errors.find(
      (e) => e.key === 'validationCommanderColorIdentity'
    );
    expect(identity?.params).toMatchObject({ list: 'Counterspell (U)', cmdColors: 'W' });
  });

  it('combines the identity of both commanders before judging the rest of the deck', () => {
    const deck = [
      legendaryCreature('WU A', { color_identity: ['W'], oracle_text: 'Partner' }),
      legendaryCreature('WU B', { color_identity: ['U'], oracle_text: 'Partner' }),
      makeCard({ name: 'Azorius Charm', color_identity: ['W', 'U'] })
    ];
    expect(errorKeys(deck, DeckFormatType.COMMANDER)).not.toContain('validationCommanderColorIdentity');
  });

  it('reports a colourless commander identity as C', () => {
    const deck = [
      legendaryCreature('Karn', { color_identity: [] }),
      makeCard({ name: 'Counterspell', color_identity: ['U'] })
    ];
    const identity = validateDeck(deck, DeckFormatType.COMMANDER).errors.find(
      (e) => e.key === 'validationCommanderColorIdentity'
    );
    expect(identity?.params).toMatchObject({ cmdColors: 'C' });
  });

  it('truncates the offending list after three cards', () => {
    const deck = [
      legendaryCreature('Mono White Cmd', { color_identity: ['W'] }),
      ...['A', 'B', 'C', 'D'].map((name) => makeCard({ name, color_identity: ['U'] }))
    ];
    const identity = validateDeck(deck, DeckFormatType.COMMANDER).errors.find(
      (e) => e.key === 'validationCommanderColorIdentity'
    );
    expect(identity?.params?.list).toBe('A (U), B (U), C (U)...');
  });

  it('names a repeated card once', () => {
    const deck = [
      legendaryCreature('Mono White Cmd', { color_identity: ['W'] }),
      ...copies(4, { name: 'Island', color_identity: ['U'] })
    ];
    const identity = validateDeck(deck, DeckFormatType.COMMANDER).errors.find(
      (e) => e.key === 'validationCommanderColorIdentity'
    );
    expect(identity?.params?.list).toBe('Island (U)');
  });
});

describe('validateDeck — Vintage restricted list', () => {
  const restricted = (name: string) =>
    makeCard({
      name,
      legalities: {
        standard: 'not_legal',
        modern: 'not_legal',
        legacy: 'banned',
        commander: 'legal',
        pauper: 'not_legal',
        vintage: 'restricted',
        pioneer: 'not_legal'
      }
    });

  it('allows a single copy of a restricted card', () => {
    const deck = [restricted('Black Lotus'), ...uniqueCards(59)];
    expect(errorKeys(deck, DeckFormatType.VINTAGE)).not.toContain('validationRestrictedList');
  });

  it('flags a second copy of a restricted card', () => {
    const deck = [restricted('Black Lotus'), restricted('Black Lotus'), ...uniqueCards(58)];
    const result = validateDeck(deck, DeckFormatType.VINTAGE).errors.find((e) => e.key === 'validationRestrictedList');
    expect(result?.params).toMatchObject({ list: 'Black Lotus' });
  });

  it('ignores the restricted status outside Vintage', () => {
    const deck = [restricted('Black Lotus'), restricted('Black Lotus'), ...uniqueCards(58)];
    expect(errorKeys(deck, DeckFormatType.MODERN)).not.toContain('validationRestrictedList');
  });
});

// Zones existed in the model and in the UI, but validation ignored them entirely: every
// card in the deck object was counted, whichever pile it sat in. A maybeboard is a
// scratchpad — counting it toward the 60-card minimum, or toward the 4-copy limit, makes
// the validator answer a question nobody asked.
describe('validateDeck — deck zones', () => {
  const inZone = (zone: DeckZone, n: number, overrides: Partial<Card> = {}): Card[] =>
    Array.from({ length: n }, (_, i) => makeCard({ ...overrides, name: `${zone} ${i}`, zone }));

  it('does not count maybeboard cards toward the minimum deck size', () => {
    const deck = [...uniqueCards(59, { rarity: 'common' }), ...inZone(DeckZone.MAYBEBOARD, 10)];
    expect(errorKeys(deck, DeckFormatType.STANDARD)).toContain('validationMinCards');
  });

  it('does not count sideboard cards toward the minimum deck size', () => {
    const deck = [...uniqueCards(59, { rarity: 'common' }), ...inZone(DeckZone.SIDEBOARD, 15)];
    expect(errorKeys(deck, DeckFormatType.STANDARD)).toContain('validationMinCards');
  });

  it('ignores maybeboard copies when applying the four-copy limit', () => {
    const deck = [
      ...copies(4, { name: 'Lightning Bolt' }),
      ...copies(3, { name: 'Lightning Bolt', zone: DeckZone.MAYBEBOARD }),
      ...uniqueCards(56, { rarity: 'common' })
    ];
    expect(errorKeys(deck, DeckFormatType.STANDARD)).not.toContain('validationMaxCopies');
  });

  // The sideboard is part of the deck for copy limits: 3 main + 2 side is 5 copies.
  it('counts sideboard copies toward the four-copy limit', () => {
    const deck = [
      ...copies(3, { name: 'Lightning Bolt' }),
      ...copies(2, { name: 'Lightning Bolt', zone: DeckZone.SIDEBOARD }),
      ...uniqueCards(57, { rarity: 'common' })
    ];
    const violation = validateDeck(deck, DeckFormatType.STANDARD).errors.find((e) => e.key === 'validationMaxCopies');
    expect(violation?.params).toMatchObject({ name: 'Lightning Bolt', count: 5 });
  });

  it("counts only the main deck toward Commander's exact 100", () => {
    const commander = makeCard({ name: 'Cmd', type_line: 'Legendary Creature — Human', isCommander: true });
    const deck = [commander, ...uniqueCards(99), ...inZone(DeckZone.MAYBEBOARD, 5)];
    expect(errorKeys(deck, DeckFormatType.COMMANDER)).not.toContain('validationCommanderExactCards');
  });

  it('still flags a non-common sitting in the Pauper sideboard', () => {
    const deck = [
      ...uniqueCards(60, { rarity: 'common' }),
      makeCard({ name: 'Fancy', rarity: 'rare', zone: DeckZone.SIDEBOARD })
    ];
    expect(errorKeys(deck, DeckFormatType.PAUPER)).toContain('validationPauperCommonsOnly');
  });

  it('reports a deck that exists only in the maybeboard as empty', () => {
    expect(errorKeys(inZone(DeckZone.MAYBEBOARD, 60), DeckFormatType.STANDARD)).toEqual(['validationEmptyDeck']);
  });
});

// Reported from a real Commander deck: 28 Snow-Covered Forests flagged as a singleton
// violation. Scryfall types them "Basic Snow Land — Forest", so the old substring check
// for "basic land" never matched — the snow supertype sits between the two words.
describe('validateDeck — basic land detection', () => {
  const commander = () => makeCard({ name: 'Cmd', type_line: 'Legendary Creature — Elf Druid', isCommander: true });

  const singletonErrorsFor = (typeLine: string, name: string) => {
    const deck = [commander(), ...Array.from({ length: 28 }, () => makeCard({ name, type_line: typeLine }))];
    return validateDeck(deck, DeckFormatType.COMMANDER).errors.filter((e) => e.key === 'validationCommanderSingleton');
  };

  it.each([
    ['Basic Land — Forest', 'Forest'],
    ['Basic Snow Land — Forest', 'Snow-Covered Forest'],
    ['Basic Snow Land — Island', 'Snow-Covered Island'],
    // Localised type lines: these never matched the English substring, and Spanish basic
    // names are absent from BASIC_LAND_NAMES entirely.
    ['Terreno Básico — Floresta', 'Floresta'],
    ['Terreno Básico da Neve — Floresta', 'Floresta Coberta de Neve'],
    ['Tierra Básica — Bosque', 'Bosque'],
    ['Tierra básica nívea — Bosque', 'Bosque Nevado']
  ])('exempts %s from the Commander singleton rule', (typeLine, name) => {
    expect(singletonErrorsFor(typeLine, name)).toEqual([]);
  });

  // The exemption must stay narrow: a non-basic land is still singleton-bound.
  it('still applies the singleton rule to a non-basic land', () => {
    const errors = singletonErrorsFor('Land — Forest', 'Snow-Covered Wastes Impostor');
    expect(errors[0]?.params).toMatchObject({ count: 28 });
  });

  it('still applies the four-copy limit to a non-basic land in Standard', () => {
    const deck = [...copies(5, { name: 'Sunken Ruins', type_line: 'Land' }), ...uniqueCards(55, { rarity: 'common' })];
    const errors = validateDeck(deck, DeckFormatType.STANDARD).errors.filter((e) => e.key === 'validationMaxCopies');
    expect(errors[0]?.params).toMatchObject({ name: 'Sunken Ruins', count: 5 });
  });

  it('exempts basic lands from the four-copy limit whatever their type line says', () => {
    const deck = [
      ...copies(24, { name: 'Snow-Covered Mountain', type_line: 'Basic Snow Land — Mountain' }),
      ...uniqueCards(36, { rarity: 'common' })
    ];
    expect(errorKeys(deck, DeckFormatType.STANDARD)).not.toContain('validationMaxCopies');
  });
});

describe('cardFormatStatus', () => {
  /** Only the legality being exercised needs to be set; the rest default to legal. */
  const card = (overrides: Omit<Partial<Card>, 'legalities'> & { legalities?: Record<string, string> } = {}): Card =>
    ({
      id: 'c',
      name: 'Card',
      type_line: 'Instant',
      rarity: 'common',
      ...overrides,
      legalities: {
        standard: 'legal',
        modern: 'legal',
        legacy: 'legal',
        commander: 'legal',
        pauper: 'legal',
        vintage: 'legal',
        pioneer: 'legal',
        ...(overrides.legalities ?? {})
      }
    }) as Card;

  it('treats everything as legal without a format, or in freeform', () => {
    expect(cardFormatStatus(card({ rarity: 'mythic' }))).toBe('legal');
    expect(cardFormatStatus(card({ rarity: 'mythic' }), DeckFormatType.FREEFORM)).toBe('legal');
  });

  it('reports banned and restricted from the format legality', () => {
    expect(cardFormatStatus(card({ legalities: { modern: 'banned' } }), DeckFormatType.MODERN)).toBe('banned');
    expect(cardFormatStatus(card({ legalities: { vintage: 'restricted' } }), DeckFormatType.VINTAGE)).toBe(
      'restricted'
    );
  });

  // The reported gap: an uncommon made a Pauper deck invalid with nothing marked on the card.
  it('trusts the Pauper list over the rarity of one printing', () => {
    expect(cardFormatStatus(card({ rarity: 'uncommon', legalities: { pauper: 'legal' } }), DeckFormatType.PAUPER)).toBe(
      'legal'
    );
    expect(cardFormatStatus(card({ rarity: 'uncommon', legalities: { pauper: '' } }), DeckFormatType.PAUPER)).toBe(
      'invalid'
    );
    expect(cardFormatStatus(card({ rarity: 'common', legalities: { pauper: 'legal' } }), DeckFormatType.PAUPER)).toBe(
      'legal'
    );
  });

  it('marks a card outside the format pool as invalid', () => {
    expect(cardFormatStatus(card({ legalities: { standard: 'not_legal' } }), DeckFormatType.STANDARD)).toBe('invalid');
  });

  // Banned outranks the rarity rule: the more specific reason is the useful one.
  it('prefers banned over the Pauper rarity rule', () => {
    const banned = card({ rarity: 'uncommon', legalities: { pauper: 'banned' } });
    expect(cardFormatStatus(banned, DeckFormatType.PAUPER)).toBe('banned');
  });

  // Scryfall returns `not_legal` in every format for a token, since a token is never a
  // deck entry. Read as a verdict, that badged the deck's own tokens INVALID.
  it('never marks a token as invalid, whatever its legalities say', () => {
    const scryfallToken = card({
      layout: 'token',
      type_line: 'Token Creature — Goblin',
      legalities: { standard: 'not_legal', modern: 'not_legal', pauper: 'not_legal', commander: 'not_legal' }
    });

    expect(cardFormatStatus(scryfallToken, DeckFormatType.STANDARD)).toBe('legal');
    expect(cardFormatStatus(scryfallToken, DeckFormatType.COMMANDER)).toBe('legal');
    // Pauper reads rarity rather than legality, and a token is not a common.
    expect(cardFormatStatus({ ...scryfallToken, rarity: 'uncommon' }, DeckFormatType.PAUPER)).toBe('legal');
  });

  // A preset token minted locally has no Scryfall metadata, which is why only some
  // tokens carried the badge: the flagged ones were the ones that had been fetched.
  it('recognises a locally minted preset token', () => {
    const preset = card({ id: 'token-soldier-a1b2c3', name: 'Soldier', type_line: 'Token Creature — Soldier' });
    delete (preset as Partial<Card>).legalities;

    expect(cardFormatStatus(preset, DeckFormatType.MODERN)).toBe('legal');
  });
});

describe('validateDeck — cards with their own deck rules', () => {
  const copies = (n: number, overrides: Partial<Card>) => Array.from({ length: n }, () => makeCard(overrides));

  it.each([
    ['any number of', 30, 31, DeckFormatType.MODERN],
    ['up to seven', 7, 8, DeckFormatType.MODERN],
    ['any number of', 30, 31, DeckFormatType.COMMANDER]
  ])('lets a deck run %s copies when the card says so', (limit, allowed, over, format) => {
    const named = { name: 'Rat', oracle_text: `A deck can have ${limit} cards named Rat.` };
    const key = format === DeckFormatType.COMMANDER ? 'validationCommanderSingleton' : 'validationMaxCopies';
    expect(errorKeys(copies(allowed, named), format)).not.toContain(key);
    if (limit !== 'any number of') expect(errorKeys(copies(over, named), format)).toContain(key);
  });

  it('holds the sideboard to fifteen cards', () => {
    const side = (n: number) => uniqueCards(n, { zone: DeckZone.SIDEBOARD });
    expect(errorKeys([...uniqueCards(60), ...side(15)], DeckFormatType.MODERN)).not.toContain(
      'validationSideboardSize'
    );
    expect(errorKeys([...uniqueCards(60), ...side(16)], DeckFormatType.MODERN)).toContain('validationSideboardSize');
  });
});

describe('validateDeck — who may lead a Commander deck', () => {
  const invalid = 'validationCommanderInvalidCommander';
  const leads = (overrides: Partial<Card>) =>
    !errorKeys([makeCard({ isCommander: true, ...overrides })], DeckFormatType.COMMANDER).includes(invalid);

  it.each([
    ['a legendary Vehicle', { type_line: 'Legendary Artifact — Vehicle' }, true],
    [
      'Grist, a creature everywhere but the battlefield',
      {
        type_line: 'Legendary Planeswalker — Grist',
        oracle_text:
          "As long as Grist isn't on the battlefield, it's a 1/1 Insect creature in addition to its other types."
      },
      true
    ],
    [
      'a planeswalker that says so',
      { type_line: 'Legendary Planeswalker — Daretti', oracle_text: 'Daretti, Scrap Savant can be your commander.' },
      true
    ],
    ['any other planeswalker', { type_line: 'Legendary Planeswalker — Jace', oracle_text: '' }, false],
    ['a land with a legendary creature on its back', { type_line: 'Land // Legendary Creature — Demon' }, false]
  ])('%s', (_name, overrides, expected) => {
    expect(leads(overrides)).toBe(expected);
  });

  it('pairs "Partner with" only with the card it names', () => {
    const pir = legendaryCreature('Pir', { oracle_text: 'Partner with Toothy (When this creature enters, …)' });
    const toothy = legendaryCreature('Toothy', { oracle_text: 'Partner with Pir (When this creature enters, …)' });
    const other = legendaryCreature('Tymna', {
      oracle_text: 'Partner (You can have two commanders if both have partner.)'
    });
    const problem = 'validationCommanderInvalidPartnership';
    expect(errorKeys([pir, toothy], DeckFormatType.COMMANDER)).not.toContain(problem);
    expect(errorKeys([pir, other], DeckFormatType.COMMANDER)).toContain(problem);
  });
});

describe.each([DeckFormatType.PIONEER, DeckFormatType.LEGACY])('validateDeck in %s', (format) => {
  const legal = { legalities: { [format]: 'legal' } as Card['legalities'] };

  it('takes 60 cards with up to four copies of each', () => {
    const deck = [...copies(4, { name: 'Bolt', ...legal }), ...uniqueCards(56, legal)];
    expect(validateDeck(deck, format)).toEqual({ isValid: true, errors: [] });
    expect(errorKeys(deck.slice(1), format)).toEqual(['validationMinCards']);
    expect(errorKeys([...deck, makeCard({ name: 'Bolt', ...legal })], format)).toEqual(['validationMaxCopies']);
  });

  it.each([
    ['banned', 'validationBanlist'],
    ['not_legal', 'validationNotLegal']
  ])('refuses a card that Scryfall marks %s', (status, problem) => {
    const deck = [
      makeCard({ name: 'Refused', legalities: { [format]: status } as Card['legalities'] }),
      ...uniqueCards(59, legal)
    ];
    expect(errorKeys(deck, format)).toEqual([problem]);
  });
});

describe('validateDeck in Brawl', () => {
  const planeswalker = makeCard({
    name: 'Teferi',
    type_line: 'Legendary Planeswalker — Teferi',
    color_identity: ['W', 'U'],
    isCommander: true
  });
  const basic = (name: string, color: string) =>
    makeCard({ name, type_line: `Basic Land — ${name}`, color_identity: [color] });

  it('takes exactly 100 different cards led by any legendary planeswalker', () => {
    const deck = [planeswalker, ...uniqueCards(99)];
    expect(validateDeck(deck, DeckFormatType.BRAWL)).toEqual({ isValid: true, errors: [] });
    expect(errorKeys(deck, DeckFormatType.COMMANDER)).toEqual(['validationCommanderInvalidCommander']);
    expect(errorKeys(deck.slice(0, 60), DeckFormatType.BRAWL)).toEqual(['validationCommanderExactCards']);
  });

  it('refuses a second copy, a missing commander and a planeswalker that is not legendary', () => {
    const twins = [planeswalker, ...copies(2, { name: 'Twin' }), ...uniqueCards(97)];
    expect(errorKeys(twins, DeckFormatType.BRAWL)).toEqual(['validationCommanderSingleton']);
    expect(errorKeys(uniqueCards(100), DeckFormatType.BRAWL)).toEqual(['validationCommanderNoCommander']);
    const plain = { ...planeswalker, type_line: 'Planeswalker — Teferi' };
    expect(errorKeys([plain, ...uniqueCards(99)], DeckFormatType.BRAWL)).toEqual([
      'validationCommanderInvalidCommander'
    ]);
  });

  it('lets a colorless commander run basic lands of one type, and no other colored card', () => {
    const karn = { ...planeswalker, name: 'Karn', color_identity: [] };
    const deck = [
      karn,
      ...uniqueCards(60, { color_identity: [] }),
      ...Array.from({ length: 39 }, () => basic('Island', 'U'))
    ];
    const problem = ['validationCommanderColorIdentity'];
    expect(errorKeys(deck, DeckFormatType.BRAWL)).toEqual([]);
    expect(errorKeys([...deck.slice(0, -1), basic('Forest', 'G')], DeckFormatType.BRAWL)).toEqual(problem);
    expect(
      errorKeys([...deck.slice(0, -1), makeCard({ name: 'Opt', color_identity: ['U'] })], DeckFormatType.BRAWL)
    ).toEqual(problem);
    const creature = { ...karn, type_line: 'Legendary Artifact Creature — Golem' };
    expect(errorKeys([creature, ...deck.slice(1)], DeckFormatType.COMMANDER)).toEqual(problem);
  });

  it('keeps the basic lands of a colored commander inside its colors', () => {
    const deck = [planeswalker, ...uniqueCards(98), basic('Forest', 'G')];
    expect(errorKeys(deck, DeckFormatType.BRAWL)).toEqual(['validationCommanderColorIdentity']);
  });
});

describe('copyLimit', () => {
  it('is four in a sixty-card format and one beside a commander', () => {
    expect(copyLimit(makeCard({ name: 'Lightning Bolt' }), DeckFormatType.MODERN)).toBe(4);
    expect(copyLimit(makeCard({ name: 'Sol Ring' }), DeckFormatType.COMMANDER)).toBe(1);
  });

  it('is none for a basic land, for a freeform deck and for a deck without a format', () => {
    const mountain = makeCard({ name: 'Mountain', type_line: 'Basic Land — Mountain' });
    expect(copyLimit(mountain, DeckFormatType.COMMANDER)).toBe(Infinity);
    expect(copyLimit(makeCard({ name: 'Lightning Bolt' }), DeckFormatType.FREEFORM)).toBe(Infinity);
    expect(copyLimit(makeCard({ name: 'Lightning Bolt' }))).toBe(Infinity);
  });
});

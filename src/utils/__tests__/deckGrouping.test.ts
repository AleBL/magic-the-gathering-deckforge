import { describe, expect, it } from 'vitest';
import { groupCards, groupCardsByUnique, translateGroupTitle, sortCards, getCardImageUrl } from '../deckGrouping';
import { GroupCriteria, SortCriteria } from '../../types/enums';
import { makeCard } from '../../test/factories';
import { Card } from '../../types/Card';

describe('sortCards', () => {
  const named = (name: string, extra: Partial<Card> = {}) => makeCard({ name, printed_name: undefined, ...extra });

  it('sorts by name alphabetically', () => {
    const cards = [named('Charlie'), named('Alice'), named('Bob')];
    const result = sortCards(cards, SortCriteria.NAME);
    expect(result.map((c) => c.name)).toEqual(['Alice', 'Bob', 'Charlie']);
  });

  // The list shows the printed (localized) name, so that is the order it has to read in.
  it('sorts by the name the list shows, not the English one', () => {
    const cards = [
      makeCard({ name: 'Lightning Bolt', printed_name: 'Raio' }),
      makeCard({ name: 'Skullcrack', printed_name: 'Quebra-crânio' }),
      makeCard({ name: 'Searing Blaze', printed_name: 'Labareda Cauterizante' })
    ];
    const result = sortCards(cards, SortCriteria.NAME);
    expect(result.map((c) => c.printed_name)).toEqual(['Labareda Cauterizante', 'Quebra-crânio', 'Raio']);
  });

  it('sorts by cmc ascending, breaking ties by name', () => {
    const cards = [named('Zed', { cmc: 1 }), named('Ada', { cmc: 1 }), named('Big', { cmc: 5 })];
    const result = sortCards(cards, SortCriteria.CMC);
    expect(result.map((c) => c.name)).toEqual(['Ada', 'Zed', 'Big']);
  });

  it('sorts by rarity from mythic down to common', () => {
    const cards = [
      makeCard({ name: 'C', rarity: 'common' }),
      makeCard({ name: 'M', rarity: 'mythic' }),
      makeCard({ name: 'U', rarity: 'uncommon' }),
      makeCard({ name: 'R', rarity: 'rare' })
    ];
    const result = sortCards(cards, SortCriteria.RARITY);
    expect(result.map((c) => c.rarity)).toEqual(['mythic', 'rare', 'uncommon', 'common']);
  });

  it('does not mutate the input array', () => {
    const cards = [makeCard({ name: 'B' }), makeCard({ name: 'A' })];
    const original = [...cards];
    sortCards(cards, SortCriteria.NAME);
    expect(cards).toEqual(original);
  });
});

describe('groupCards', () => {
  it('returns a single untitled group when grouping is NONE', () => {
    const cards = [makeCard({ name: 'A' }), makeCard({ name: 'B' })];
    const groups = groupCards(cards, GroupCriteria.NONE, SortCriteria.NAME);
    expect(groups).toHaveLength(1);
    expect(groups[0].title).toBe('');
    expect(groups[0].cards).toHaveLength(2);
  });

  it('groups by card type, bucketing unknown types as "other"', () => {
    const cards = [
      makeCard({ name: 'Bear', type_line: 'Creature — Bear' }),
      makeCard({ name: 'Wastes', type_line: 'Basic Land' }),
      makeCard({ name: 'Bolt', type_line: 'Instant' }),
      makeCard({ name: 'Mystery', type_line: 'Conspiracy' })
    ];
    const groups = groupCards(cards, GroupCriteria.TYPE, SortCriteria.NAME);
    const byTitle = Object.fromEntries(groups.map((g) => [g.title, g.cards.map((c) => c.name)]));
    expect(byTitle.creature).toEqual(['Bear']);
    expect(byTitle.land).toEqual(['Wastes']);
    expect(byTitle.instant).toEqual(['Bolt']);
    expect(byTitle.other).toEqual(['Mystery']);
  });

  it('orders type groups like a decklist, with lands last', () => {
    const cards = [
      makeCard({ name: 'Wastes', type_line: 'Basic Land' }),
      makeCard({ name: 'Ponder', type_line: 'Sorcery' }),
      makeCard({ name: 'Bolt', type_line: 'Instant' }),
      makeCard({ name: 'Bear', type_line: 'Creature — Bear' }),
      makeCard({ name: 'Ring', type_line: 'Artifact' })
    ];
    const titles = groupCards(cards, GroupCriteria.TYPE, SortCriteria.NAME).map((group) => group.title);
    expect(titles).toEqual(['creature', 'instant', 'sorcery', 'artifact', 'land']);
  });

  it('groups by CMC and orders buckets numerically with a 7+ bucket', () => {
    const cards = [
      makeCard({ name: 'Big', cmc: 8 }),
      makeCard({ name: 'Cheap', cmc: 0 }),
      makeCard({ name: 'Mid', cmc: 3 })
    ];
    const groups = groupCards(cards, GroupCriteria.CMC, SortCriteria.NAME);
    expect(groups.map((g) => g.title)).toEqual(['CMC 0', 'CMC 3', 'CMC 7+']);
  });

  // A land costs nothing but is not a zero-drop: by mana value the lands are their own group,
  // last, as a curve is laid out, instead of sharing "CMC 0" with a Walking Ballista.
  it('gives lands their own group, last, by mana value', () => {
    const cards = [
      makeCard({ name: 'Mountain', cmc: 0, type_line: 'Basic Land — Mountain' }),
      makeCard({ name: 'Ballista', cmc: 0, type_line: 'Artifact Creature — Construct' }),
      makeCard({ name: 'Bolt', cmc: 1, type_line: 'Instant' }),
      makeCard({ name: 'Emeria Call', cmc: 7, type_line: 'Sorcery // Land' })
    ];
    const groups = groupCards(cards, GroupCriteria.CMC, SortCriteria.NAME);
    expect(groups.map((g) => [g.title, g.cards.map((card) => card.name)])).toEqual([
      ['CMC 0', ['Ballista']],
      ['CMC 1', ['Bolt']],
      ['CMC 7+', ['Emeria Call']],
      ['land', ['Mountain']]
    ]);
  });

  // The face a card is cast as decides: a battle that transforms into a creature is a battle,
  // an adventurer is a creature, a spell with a land on its back is a spell.
  it('sorts by the front face and gives battles a group of their own', () => {
    const cards = [
      makeCard({ name: 'Invasion', type_line: 'Battle — Siege // Creature — Dragon' }),
      makeCard({ name: 'Giant', type_line: 'Creature — Giant // Instant — Adventure' }),
      makeCard({ name: 'Call', type_line: 'Sorcery // Land' })
    ];
    const groups = groupCards(cards, GroupCriteria.TYPE, SortCriteria.NAME);
    expect(groups.map((g) => [g.title, g.cards.map((card) => card.name)])).toEqual([
      ['creature', ['Giant']],
      ['sorcery', ['Call']],
      ['battle', ['Invasion']]
    ]);
  });

  it('groups by color into mono, multicolor, and colorless buckets', () => {
    const cards = [
      makeCard({ name: 'Whitey', colors: ['W'] }),
      makeCard({ name: 'Gold', colors: ['W', 'U'] }),
      makeCard({ name: 'Rock', colors: [] })
    ];
    const groups = groupCards(cards, GroupCriteria.COLOR, SortCriteria.NAME);
    const titles = groups.map((g) => g.title);
    expect(titles).toContain('white');
    expect(titles).toContain('multicolored');
    expect(titles).toContain('colorless');
  });
});

describe('groupCardsByUnique', () => {
  it('collapses copies of the same printing into counts', () => {
    const cards = [
      makeCard({ id: 'bolt-m10', name: 'Lightning Bolt' }),
      makeCard({ id: 'bolt-m10', name: 'Lightning Bolt' }),
      makeCard({ id: 'counterspell-7ed', name: 'Counterspell' })
    ];
    const grouped = groupCardsByUnique(cards);
    expect(grouped).toHaveLength(2);
    expect(grouped.find((g) => g.name === 'Lightning Bolt')?.count).toBe(2);
    expect(grouped.find((g) => g.name === 'Counterspell')?.count).toBe(1);
  });

  // The reported bug: changing one Island's art and adding another Island produced a
  // single pile wearing the changed art.
  it('keeps two printings of one card apart', () => {
    const grouped = groupCardsByUnique([
      makeCard({ id: 'island-unf', name: 'Island', set: 'unf' }),
      makeCard({ id: 'island-unf', name: 'Island', set: 'unf' }),
      makeCard({ id: 'island-unf', name: 'Island', set: 'unf' }),
      makeCard({ id: 'island-znr', name: 'Island', set: 'znr' })
    ]);

    expect(grouped).toHaveLength(2);
    expect(grouped.map((group) => group.count)).toEqual([3, 1]);
    // Four copies in the deck either way — only the pile count changed.
    expect(grouped.reduce((total, group) => total + group.count, 0)).toBe(4);
  });

  it('gives each printing a distinct key, since the name no longer separates them', () => {
    const grouped = groupCardsByUnique([
      makeCard({ id: 'island-unf', name: 'Island' }),
      makeCard({ id: 'island-znr', name: 'Island' })
    ]);

    expect(new Set(grouped.map((group) => group.key)).size).toBe(2);
  });

  it('returns an empty list for an empty deck', () => {
    expect(groupCardsByUnique([])).toEqual([]);
  });
});

describe('getCardImageUrl', () => {
  it('prefers an explicitly selected print image', () => {
    const card = makeCard({
      selectedPrintImageUri: 'https://example.test/selected.png',
      image_uris: { small: '', normal: 'https://example.test/normal.png', large: '', png: '' }
    });
    expect(getCardImageUrl(card)).toBe('https://example.test/selected.png');
  });

  it('falls back to the normal image when no gatherer image exists', () => {
    const card = makeCard({
      image_uris: { small: '', normal: 'https://example.test/normal.png', large: '', png: '' }
    });
    expect(getCardImageUrl(card)).toBe('https://example.test/normal.png');
  });

  it("uses the English scan when a localized printing only has Scryfall's stand-in image", () => {
    const card = makeCard({
      lang: 'pt',
      set: 'm10',
      collector_number: '125',
      image_status: 'placeholder',
      image_uris: { small: '', normal: 'https://example.test/stand-in.png', large: '', png: '' }
    });
    expect(getCardImageUrl(card)).toBe('https://api.scryfall.com/cards/m10/125/en?format=image&version=normal');
  });

  it('keeps a localized scan Scryfall does have', () => {
    const card = makeCard({
      lang: 'pt',
      set: 'm10',
      collector_number: '125',
      image_status: 'highres_scan',
      image_uris: { small: '', normal: 'https://example.test/pt.png', large: '', png: '' }
    });
    expect(getCardImageUrl(card)).toBe('https://example.test/pt.png');
  });

  it('builds a Scryfall named endpoint for basic lands with no image', () => {
    const card = makeCard({ name: 'Forest', image_uris: undefined, card_faces: undefined });
    expect(getCardImageUrl(card)).toBe('https://api.scryfall.com/cards/named?exact=forest&format=image');
  });

  it('returns an empty string when no image and not a basic land', () => {
    const card = makeCard({ name: 'Nonbasic Thing', image_uris: undefined, card_faces: undefined });
    expect(getCardImageUrl(card)).toBe('');
  });
});

describe('translateGroupTitle', () => {
  const t = (key: string, options?: Record<string, unknown>) => (options ? `${key}(${JSON.stringify(options)})` : key);

  it('names type and colour groups through the search labels', () => {
    expect(translateGroupTitle('battle', t)).toBe('search.battle');
    expect(translateGroupTitle('land', t)).toBe('search.land');
    expect(translateGroupTitle('multicolored', t)).toBe('search.multicolored');
  });

  it('names a mana value group in words instead of "CMC"', () => {
    expect(translateGroupTitle('CMC 3', t)).toBe('search.manaValueGroup({"value":"3"})');
    expect(translateGroupTitle('CMC 7+', t)).toBe('search.manaValueGroup({"value":"7+"})');
  });
});

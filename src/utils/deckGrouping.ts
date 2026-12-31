import { Card } from '../types/Card';
import { GroupCriteria, SortCriteria } from '../types/enums';
import { cardColors, frontTypeLine, localizedCardName } from './cardFaces';

export interface GroupedCards {
  title: string;
  cards: Card[];
}

export interface DeckCardGrouped {
  name: string;
  count: number;
  card: Card;
  /** Stable React key: two printings of one card share a name but not this. */
  key: string;
}

const RARITY_WEIGHT: Record<string, number> = { mythic: 4, rare: 3, uncommon: 2, common: 1 };
const rarityWeight = (card: Card) => RARITY_WEIGHT[card.rarity?.toLowerCase()] || 0;

export const sortCards = (cardsList: Card[], sortCriteria: SortCriteria): Card[] => {
  // By the name the list shows: sorting on the English name put "Raio" (Lightning Bolt) ahead
  // of "Labareda Cauterizante" (Searing Blaze), which read as no sort at all.
  const byName = (a: Card, b: Card) => localizedCardName(a).localeCompare(localizedCardName(b));

  return [...cardsList].sort((a, b) => {
    if (sortCriteria === SortCriteria.CMC) return (a.cmc || 0) - (b.cmc || 0) || byName(a, b);
    if (sortCriteria === SortCriteria.RARITY) return rarityWeight(b) - rarityWeight(a) || byName(a, b);
    return byName(a, b);
  });
};

/** A decklist's own order for type groups: spells first, lands last. The alphabet put Land between Instant and Sorcery. */
const TYPE_GROUP_ORDER = [
  'creature',
  'planeswalker',
  'instant',
  'sorcery',
  'artifact',
  'enchantment',
  'battle',
  'other',
  'land'
];

/** Group titles that are card types or colours, named through `search.<title>`. */
const TRANSLATABLE_GROUP_TITLES = new Set([
  ...TYPE_GROUP_ORDER,
  'white',
  'blue',
  'black',
  'red',
  'green',
  'colorless',
  'multicolored'
]);

/**
 * A group's title in the reader's language: types, colours and the lands group by their keys,
 * a mana value group as "Mana value 3" ("CMC 3" was the jargon of a rules engine).
 */
export const translateGroupTitle = (title: string, t: (key: string, options?: Record<string, unknown>) => string) => {
  if (TRANSLATABLE_GROUP_TITLES.has(title)) return t(`search.${title}`);
  const manaValue = title.match(/^CMC (\d+\+?)$/);
  if (manaValue) return t('search.manaValueGroup', { value: manaValue[1] });
  return title;
};

/** A card is grouped by the first of these on its front: an artifact creature is a creature. */
const TYPE_PRIORITY = ['creature', 'planeswalker', 'instant', 'sorcery', 'enchantment', 'artifact', 'battle', 'land'];

const COLOR_GROUPS: Record<string, string> = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };

const groupTitleOf = (card: Card, groupCriteria: GroupCriteria): string => {
  const typeLine = frontTypeLine(card);
  if (groupCriteria === GroupCriteria.TYPE) return TYPE_PRIORITY.find((type) => typeLine.includes(type)) ?? 'other';
  if (groupCriteria === GroupCriteria.CMC) {
    // Lands cost nothing to play but are not zero-drops: they get their own group, last, as a
    // curve is laid out. They used to sit in "CMC 0" beside a Walking Ballista.
    if (typeLine.includes('land')) return 'land';
    const cmc = Math.floor(card.cmc || 0);
    return cmc >= 7 ? 'CMC 7+' : `CMC ${cmc}`;
  }
  const colors = cardColors(card);
  return colors.length > 1 ? 'multicolored' : (COLOR_GROUPS[colors[0]] ?? 'colorless');
};

const compareGroupTitles = (a: string, b: string, groupCriteria: GroupCriteria): number => {
  if (groupCriteria === GroupCriteria.TYPE) return TYPE_GROUP_ORDER.indexOf(a) - TYPE_GROUP_ORDER.indexOf(b);
  if (groupCriteria === GroupCriteria.CMC) {
    const rank = (title: string) => (title === 'land' ? Infinity : parseInt(title.replace(/\D/g, '')));
    return rank(a) - rank(b);
  }
  return a.localeCompare(b);
};

export const groupCards = (
  cardsList: Card[],
  groupCriteria: GroupCriteria,
  sortCriteria: SortCriteria
): GroupedCards[] => {
  const sorted = sortCards(cardsList, sortCriteria);
  if (groupCriteria === GroupCriteria.NONE) return [{ title: '', cards: sorted }];

  const groups = new Map<string, Card[]>();
  sorted.forEach((card) => {
    const title = groupTitleOf(card, groupCriteria);
    const group = groups.get(title);
    if (group) group.push(card);
    else groups.set(title, [card]);
  });

  return Array.from(groups, ([title, cards]) => ({ title, cards })).sort((a, b) =>
    compareGroupTitles(a.title, b.title, groupCriteria)
  );
};

/**
 * Stacks copies by **printing**, not by name: four copies of a creature across four
 * editions are four things in a deck, each with its own art and its own price. Grouping by
 * name collapsed them into one pile wearing whichever art came first.
 */
export const groupCardsByUnique = (cardsList: Card[]): DeckCardGrouped[] => {
  const byPrinting = new Map<string, DeckCardGrouped>();
  cardsList.forEach((card) => {
    const existing = byPrinting.get(card.id);
    if (existing) existing.count += 1;
    else byPrinting.set(card.id, { name: card.name, count: 1, card, key: card.id });
  });
  return [...byPrinting.values()];
};

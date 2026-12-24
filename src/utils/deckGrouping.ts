import { Card } from '../types/Card';
import { GroupCriteria, SortCriteria } from '../types/enums';
import locales from '../locales';
import { scryfallNamedImageUrl, scryfallPrintingUrl } from '../constants/urls';
import { localizedCardName } from './cardFaces';

interface CardWithSelectedPrintImage extends Card {
  selectedPrintImageUri?: string;
}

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

export const sortCards = (cardsList: Card[], sortCriteria: SortCriteria): Card[] => {
  const list = [...cardsList];
  const rarityWeight: Record<string, number> = { mythic: 4, rare: 3, uncommon: 2, common: 1 };
  // By the name the list shows: sorting on the English name put "Raio" (Lightning Bolt) ahead
  // of "Labareda Cauterizante" (Searing Blaze), which read as no sort at all.
  const byName = (a: Card, b: Card) => localizedCardName(a).localeCompare(localizedCardName(b));

  return list.sort((a, b) => {
    if (sortCriteria === SortCriteria.CMC) {
      return (a.cmc || 0) - (b.cmc || 0) || byName(a, b);
    }
    if (sortCriteria === SortCriteria.RARITY) {
      const weightA = rarityWeight[a.rarity?.toLowerCase()] || 0;
      const weightB = rarityWeight[b.rarity?.toLowerCase()] || 0;
      return weightB - weightA || byName(a, b);
    }
    return byName(a, b);
  });
};

/** A decklist's own order for type groups: spells first, lands last. */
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

/** The i18n key that names a group, or null for a title shown as it is ("CMC 3"). */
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

/**
 * The type line of the face a card is cast as. A battle that transforms into a creature, or an
 * adventurer, is sorted by its front: the whole line put "Battle — Siege // Creature — Dragon"
 * among the creatures.
 */
const frontTypeLine = (card: Card): string => (card.type_line ?? '').split('//')[0].toLowerCase();

export const groupCards = (
  cardsList: Card[],
  groupCriteria: GroupCriteria,
  sortCriteria: SortCriteria
): GroupedCards[] => {
  const sorted = sortCards(cardsList, sortCriteria);

  if (groupCriteria === GroupCriteria.NONE) {
    return [{ title: '', cards: sorted }];
  }

  const groups: Record<string, Card[]> = {};

  if (groupCriteria === GroupCriteria.TYPE) {
    sorted.forEach((card) => {
      const typeLine = frontTypeLine(card);
      let key = 'other';
      if (typeLine.includes('creature')) key = 'creature';
      else if (typeLine.includes('planeswalker')) key = 'planeswalker';
      else if (typeLine.includes('instant')) key = 'instant';
      else if (typeLine.includes('sorcery')) key = 'sorcery';
      else if (typeLine.includes('enchantment')) key = 'enchantment';
      else if (typeLine.includes('artifact')) key = 'artifact';
      else if (typeLine.includes('battle')) key = 'battle';
      else if (typeLine.includes('land')) key = 'land';
      groups[key] = groups[key] || [];
      groups[key].push(card);
    });
  } else if (groupCriteria === GroupCriteria.CMC) {
    // Lands cost nothing to play but are not zero-drops: they get their own group, last, as a
    // curve is laid out. They used to sit in "CMC 0" beside a Walking Ballista.
    sorted.forEach((card) => {
      const cmc = Math.floor(card.cmc || 0);
      const isLand = frontTypeLine(card).includes('land');
      const key = isLand ? 'land' : cmc >= 7 ? 'CMC 7+' : `CMC ${cmc}`;
      groups[key] = groups[key] || [];
      groups[key].push(card);
    });
  } else if (groupCriteria === GroupCriteria.COLOR) {
    sorted.forEach((card) => {
      const colors = card.colors;
      let key = 'colorless';
      if (colors && colors.length > 1) {
        key = 'multicolored';
      } else if (colors && colors.length === 1) {
        const c = colors[0];
        if (c === 'W') key = 'white';
        else if (c === 'U') key = 'blue';
        else if (c === 'B') key = 'black';
        else if (c === 'R') key = 'red';
        else if (c === 'G') key = 'green';
      }
      groups[key] = groups[key] || [];
      groups[key].push(card);
    });
  }

  const orderedGroups = Object.entries(groups).map(([title, cards]) => ({ title, cards }));

  if (groupCriteria === GroupCriteria.CMC) {
    const rank = (title: string) => (title === 'land' ? Infinity : parseInt(title.replace(/\D/g, '')) || 0);
    return orderedGroups.sort((a, b) => rank(a.title) - rank(b.title));
  }

  // Type groups follow a decklist's own order (spells first, lands last), not the alphabet,
  // which put Land between Instant and Sorcery.
  if (groupCriteria === GroupCriteria.TYPE) {
    const rank = (title: string) => {
      const index = TYPE_GROUP_ORDER.indexOf(title);
      return index === -1 ? TYPE_GROUP_ORDER.length : index;
    };
    return orderedGroups.sort((a, b) => rank(a.title) - rank(b.title));
  }

  return orderedGroups.sort((a, b) => a.title.localeCompare(b.title));
};

/**
 * Stacks copies by **printing**, not by name: four copies of a creature across four
 * editions are four things in a deck, each with its own art and its own price. Grouping by
 * name collapsed them into one pile wearing whichever art came first.
 */
export const groupCardsByUnique = (cardsList: Card[]): DeckCardGrouped[] => {
  const grouped: DeckCardGrouped[] = [];
  const byPrinting = new Map<string, DeckCardGrouped>();

  cardsList.forEach((card) => {
    const key = card.id;
    const existing = byPrinting.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      const entry = { name: card.name, count: 1, card, key };
      byPrinting.set(key, entry);
      grouped.push(entry);
    }
  });

  return grouped;
};

type LocaleTranslations = (typeof locales)['en']['translations'];
type BasicLandKey = keyof LocaleTranslations['land'];

const getBasicLandNamesMap = (): Record<string, string> => {
  const map: Record<string, string> = {};
  const landKeys: BasicLandKey[] = ['plains', 'island', 'swamp', 'mountain', 'forest', 'wastes'];

  landKeys.forEach((key) => {
    map[key] = key;
  });

  Object.values(locales).forEach(({ translations }) => {
    landKeys.forEach((key) => {
      const translatedName = translations.land[key];
      if (typeof translatedName === 'string') {
        map[translatedName.toLowerCase()] = key;
      }
    });
  });

  return map;
};

const BASIC_LAND_NAMES = getBasicLandNamesMap();

/** URL of the best available image for the card. */
export const getCardImageUrl = (card: Card): string => {
  const cardWithSelectedPrintImage = card as CardWithSelectedPrintImage;

  if (cardWithSelectedPrintImage.selectedPrintImageUri) return cardWithSelectedPrintImage.selectedPrintImageUri;

  if (card.image_uris?.gatherer) return card.image_uris.gatherer;

  // A localized printing Scryfall has no scan for shows its "Localized image not available"
  // stand-in; the English scan of the same printing pictures the card (as the grid does).
  const isStandIn = card.image_status === 'placeholder' || card.image_status === 'missing';
  if (isStandIn && card.lang && card.lang !== 'en' && card.set && card.collector_number) {
    return `${scryfallPrintingUrl(card.set, card.collector_number, 'en')}?format=image&version=normal`;
  }

  const imageUris = card.image_uris ?? card.card_faces?.[0]?.image_uris;
  const baseUrl = imageUris ? imageUris.normal || imageUris.large || '' : '';

  if (baseUrl) return baseUrl;

  const landName = BASIC_LAND_NAMES[card.name?.toLowerCase()];
  if (landName) {
    return scryfallNamedImageUrl(landName);
  }

  return '';
};

/** URL of the art crop image for the card, often used as backgrounds. */
export const getCardArtCropUrl = (card: Card): string => {
  const imageUris = card.image_uris ?? card.card_faces?.[0]?.image_uris;
  const baseUrl = imageUris ? imageUris.art_crop || imageUris.normal || imageUris.large || '' : '';

  if (baseUrl) return baseUrl;

  const landName = BASIC_LAND_NAMES[card.name?.toLowerCase()];
  if (landName) {
    return scryfallNamedImageUrl(landName);
  }

  return '';
};

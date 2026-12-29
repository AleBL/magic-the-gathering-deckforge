import { Card } from '../types/Card';
import { frontTypeLine, oracleTextOf } from './cardFaces';
import { isTokenCard } from './tokenCards';
import { DeckFormat } from '../types/Deck';
import { DeckFormatType, DeckZone } from '../types/enums';
import i18n from '../plugins/i18n';
import { BASIC_LAND_NAMES, MIN_DECK_SIZE, COMMANDER_DECK_SIZE } from '../constants';

export interface ValidationError {
  key: string;
  params?: Record<string, unknown>;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

// Full resource paths. `getResource` returns `undefined` for a miss without warning, so a
// wrong path here silently turns every check below into "no card is a legal commander".
// A test asserts each one resolves.
export const CHECK_LIST_KEYS = {
  partner: 'validation.partnerCheckList',
  friends: 'validation.friendsCheckList',
  doctor: 'validation.doctorCheckList',
  backgroundCreature: 'validation.backgroundCreatureCheckList',
  background: 'validation.backgroundCheckList',
  legendary: 'validation.legendaryCheckList',
  canBeCommander: 'validation.canBeCommanderCheckList',
  creature: 'search.creature',
  planeswalker: 'search.planeswalker',
  basicLand: 'validation.basicLandCheckList',
  land: 'search.land'
} as const;

type CheckListKey = (typeof CHECK_LIST_KEYS)[keyof typeof CHECK_LIST_KEYS];

const MAX_COPIES_PER_CARD = 4;
export const MAX_COMMANDERS = 2;
const MAX_SIDEBOARD = 15;

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** The copies a deck may run: a card's own text can lift or lower the format's limit ("up to nine cards named Nazgûl"). */
function maxCopies(card: Card, usual: number): number {
  const rule = /a deck can have (any number of|only one|up to (\w+)) cards? named/i.exec(oracleTextOf(card));
  if (!rule) return usual;
  if (rule[2]) return Math.max(usual, NUMBER_WORDS.indexOf(rule[2].toLowerCase()));
  return rule[1].toLowerCase() === 'only one' ? 1 : Infinity;
}

// All three shipped languages, not the active one: a card can arrive with its oracle text
// already translated, and matching one language would miss it.
const matchesPhraseList = (text: string, key: CheckListKey): boolean => {
  const lowerText = text.toLowerCase();
  const phrases = (['pt', 'en', 'es'] as const)
    .map((lng) => (i18n.getResource(lng, 'translations', key) as string) || '')
    .filter(Boolean)
    .flatMap((value) => value.toLowerCase().split(','));

  return phrases.some((phrase) => lowerText.includes(phrase.trim()));
};

// One place on purpose: three components used to read `card.legalities` themselves while
// Pauper's commons-only rule lived in `validateDeck` alone, so an uncommon invalidated the
// deck with no badge on the card that caused it. Anything that can invalidate a deck has to
// be visible on the card.
export type CardFormatStatus = 'legal' | 'banned' | 'restricted' | 'invalid';

export function cardFormatStatus(card: Card, format?: DeckFormat): CardFormatStatus {
  if (!format || format === DeckFormatType.FREEFORM) return 'legal';

  // Scryfall marks every format `not_legal` on a token, because a token is never a deck
  // entry to begin with. Reading that as a verdict badged the deck's own tokens as
  // invalid, and only sometimes: a token added from a local preset carries no
  // `legalities` at all, so the same tab showed some tokens flagged and others clean.
  // `validateDeck` already leaves tokens out; the badge has to agree with it.
  if (isTokenCard(card)) return 'legal';

  const legality = card.legalities?.[format as keyof typeof card.legalities];
  if (legality === 'banned') return 'banned';
  if (legality === 'restricted') return 'restricted';

  if (legality === 'not_legal') return 'invalid';
  // Pauper takes any printing of a card that was once a common, and Scryfall's list knows which.
  // The rarity of this printing decides only without that list.
  if (format === DeckFormatType.PAUPER && !legality && card.rarity && card.rarity !== 'common') return 'invalid';

  return 'legal';
}

// "Basic" and "Land" are matched as two separate words because Scryfall puts the snow
// supertype between them ("Basic Snow Land — Forest"), and through the phrase lists
// because a pt/es type line never contains the English substring.
const isBasicLand = ({ type_line = '', name }: Card): boolean =>
  (matchesPhraseList(type_line, CHECK_LIST_KEYS.basicLand) && matchesPhraseList(type_line, CHECK_LIST_KEYS.land)) ||
  BASIC_LAND_NAMES.includes(name);

const isLegendary = (card: Card) => matchesPhraseList(frontTypeLine(card), CHECK_LIST_KEYS.legendary);
const isBackground = (card: Card) => matchesPhraseList(frontTypeLine(card), CHECK_LIST_KEYS.background);

/**
 * A legendary creature, or since 2025 a legendary Vehicle or Spacecraft, or any legendary card
 * whose text allows it, also as a creature everywhere but the battlefield (Grist). Brawl adds
 * every legendary planeswalker.
 */
function canBeCommander(card: Card, format: DeckFormat): boolean {
  if (!isLegendary(card)) return false;
  const typeLine = frontTypeLine(card);
  const text = oracleTextOf(card);
  return (
    matchesPhraseList(typeLine, CHECK_LIST_KEYS.creature) ||
    (format === DeckFormatType.BRAWL && matchesPhraseList(typeLine, CHECK_LIST_KEYS.planeswalker)) ||
    /\b(vehicle|spacecraft)\b/.test(typeLine) ||
    matchesPhraseList(text, CHECK_LIST_KEYS.canBeCommander) ||
    /isn['’]t on the battlefield, it['’]s a [^.]*creature/i.test(text)
  );
}

/** "Partner with Toothy" names its one partner; "Partner—Survivors" pairs only with its own kind. */
const namedPartner = (card: Card) => /partner with ([^\n(]+)/i.exec(oracleTextOf(card))?.[1].trim().toLowerCase();
const partnerKind = (card: Card) =>
  /partner\s*[—–-]\s*([^\n(]+)/i.exec(oracleTextOf(card))?.[1].trim().toLowerCase() ?? '';

/** Whether two cards may lead a deck together. */
function canShareCommand(first: Card, second: Card): boolean {
  const both = (key: CheckListKey) => [first, second].every((card) => matchesPhraseList(oracleTextOf(card), key));
  const eitherWay = (test: (a: Card, b: Card) => boolean) => test(first, second) || test(second, first);

  if (namedPartner(first) || namedPartner(second)) {
    if (namedPartner(first) === second.name.toLowerCase() && namedPartner(second) === first.name.toLowerCase())
      return true;
  } else if (both(CHECK_LIST_KEYS.partner) && partnerKind(first) === partnerKind(second)) return true;

  return (
    both(CHECK_LIST_KEYS.friends) ||
    eitherWay(
      (companion, doctor) =>
        matchesPhraseList(oracleTextOf(companion), CHECK_LIST_KEYS.doctor) &&
        /time lord doctor/.test(frontTypeLine(doctor))
    ) ||
    eitherWay(
      (creature, background) =>
        matchesPhraseList(oracleTextOf(creature), CHECK_LIST_KEYS.backgroundCreature) && isBackground(background)
    )
  );
}

/** The formats led by a commander: exactly 100 cards, one copy of each. */
export const usesCommander = (format?: string): boolean =>
  format === DeckFormatType.COMMANDER || format === DeckFormatType.BRAWL;

/** The main deck a format asks for: exactly where a commander leads, at least elsewhere, 0 where any size goes. */
export function requiredDeckSize(format?: DeckFormat): number {
  if (!format || format === DeckFormatType.FREEFORM) return 0;
  return usesCommander(format) ? COMMANDER_DECK_SIZE : MIN_DECK_SIZE;
}

export function validateDeck(cards: Card[], format: DeckFormat): ValidationResult {
  const errors: ValidationError[] = [];

  // A card carries no zone until one is assigned, so an unset zone is the main deck.
  const zoneOf = (card: Card): DeckZone => card.zone ?? DeckZone.MAIN;

  // Size counts the main deck only, while copy limits, rarity and ban lists cover the
  // sideboard too. Maybeboard and tokens are not validated at all.
  const mainDeck = cards.filter((card) => zoneOf(card) === DeckZone.MAIN);
  const playableCards = cards.filter((card) => zoneOf(card) === DeckZone.MAIN || zoneOf(card) === DeckZone.SIDEBOARD);

  if (mainDeck.length === 0) {
    return {
      isValid: false,
      errors: [{ key: 'validationEmptyDeck' }]
    };
  }

  if (format === DeckFormatType.FREEFORM) {
    return { isValid: true, errors: [] };
  }

  const nonBasicCopiesByName: { [name: string]: number } = {};
  const usualCopies = usesCommander(format) ? 1 : MAX_COPIES_PER_CARD;
  const allowedCopies: { [name: string]: number } = {};

  playableCards.forEach((card) => {
    const { name } = card;
    if (!isBasicLand(card)) {
      nonBasicCopiesByName[name] = (nonBasicCopiesByName[name] || 0) + 1;
      allowedCopies[name] ??= maxCopies(card, usualCopies);
    }
  });

  if (!usesCommander(format)) {
    if (mainDeck.length < MIN_DECK_SIZE) {
      errors.push({
        key: 'validationMinCards',
        params: { count: mainDeck.length, size: MIN_DECK_SIZE }
      });
    }

    const sideboardSize = playableCards.length - mainDeck.length;
    if (sideboardSize > MAX_SIDEBOARD) {
      errors.push({ key: 'validationSideboardSize', params: { count: sideboardSize, size: MAX_SIDEBOARD } });
    }

    Object.entries(nonBasicCopiesByName).forEach(([name, count]) => {
      if (count > allowedCopies[name]) {
        errors.push({
          key: 'validationMaxCopies',
          params: { name, count, max: allowedCopies[name] }
        });
      }
    });
  }

  if (usesCommander(format)) {
    if (mainDeck.length !== COMMANDER_DECK_SIZE) {
      errors.push({
        key: 'validationCommanderExactCards',
        params: { count: mainDeck.length, size: COMMANDER_DECK_SIZE }
      });
    }

    Object.entries(nonBasicCopiesByName).forEach(([name, count]) => {
      if (count > allowedCopies[name]) {
        errors.push({
          key: 'validationCommanderSingleton',
          params: { name, count }
        });
      }
    });

    const commanders = mainDeck.filter((card) => card.isCommander);
    if (commanders.length === 0) {
      errors.push({
        key: 'validationCommanderNoCommander'
      });
    } else {
      if (commanders.length > MAX_COMMANDERS) {
        errors.push({
          key: 'validationCommanderMaxTwo'
        });
      } else if (commanders.length === MAX_COMMANDERS) {
        const isValidPartnership = canShareCommand(commanders[0], commanders[1]);

        if (!isValidPartnership) {
          errors.push({
            key: 'validationCommanderInvalidPartnership'
          });
        }
      }

      commanders.forEach((commander) => {
        const isValidCommander =
          canBeCommander(commander, format) || (commanders.length > 1 && isBackground(commander));

        if (!isValidCommander) {
          errors.push({
            key: 'validationCommanderInvalidCommander',
            params: { name: commander.name }
          });
        }
      });

      const commanderColors = new Set<string>();
      commanders.forEach((commander) => {
        if (commander.color_identity) {
          commander.color_identity.forEach((color) => commanderColors.add(color));
        }
      });

      // Brawl lets a colorless commander run basic lands of one type (rule 903.12e).
      const freeBasic =
        format === DeckFormatType.BRAWL && commanderColors.size === 0
          ? playableCards.find((card) => isBasicLand(card) && card.color_identity?.length)?.color_identity?.[0]
          : undefined;

      const invalidCards: { name: string; colors: string[] }[] = [];
      playableCards.forEach((card) => {
        if (card.isCommander) return;
        if (freeBasic && isBasicLand(card) && card.color_identity?.[0] === freeBasic) return;

        if (card.color_identity) {
          const hasInvalidColor = card.color_identity.some((color) => !commanderColors.has(color));
          if (hasInvalidColor) {
            invalidCards.push({ name: card.name, colors: card.color_identity });
          }
        }
      });

      if (invalidCards.length > 0) {
        const invalidList =
          invalidCards
            .slice(0, 3)
            .map((card) => `${card.name} (${card.colors.join('')})`)
            .join(', ') + (invalidCards.length > 3 ? '...' : '');

        const cmdColorsString = Array.from(commanderColors).join('') || 'C';

        errors.push({
          key: 'validationCommanderColorIdentity',
          params: {
            list: invalidList,
            cmdColors: cmdColorsString
          }
        });
      }
    }
  }

  if (format === DeckFormatType.PAUPER) {
    const nonCommonCards = playableCards.filter((card) => !card.legalities?.pauper && card.rarity !== 'common');
    if (nonCommonCards.length > 0) {
      const uniqueNonCommons = Array.from(new Set(nonCommonCards.map((c) => c.name)));
      const list = uniqueNonCommons.slice(0, 5).join(', ') + (uniqueNonCommons.length > 5 ? '...' : '');
      errors.push({
        key: 'validationPauperCommonsOnly',
        params: { list }
      });
    }
  }

  // Ban and restriction status comes from Scryfall's `legalities`, never from a list kept here.
  // "not_legal" is a card the format never allowed (Sulfuric Vortex in Modern): it fails the deck
  // as surely as a ban, and the card's own row already said "Invalid" while the deck read valid.
  const bannedMatches: string[] = [];
  const notLegalMatches: string[] = [];
  const restrictedMatches: string[] = [];

  playableCards.forEach((card) => {
    const cardName = card.name;

    if (card.legalities) {
      const status = card.legalities[format as keyof typeof card.legalities];
      if (status === 'banned') {
        bannedMatches.push(cardName);
      } else if (status === 'not_legal') {
        notLegalMatches.push(cardName);
      }
    }

    // Restricted means one copy allowed, which only Vintage uses.
    if (format === DeckFormatType.VINTAGE && card.legalities?.vintage === 'restricted') {
      const count = nonBasicCopiesByName[cardName] || 0;
      if (count > 1) {
        restrictedMatches.push(cardName);
      }
    }
  });

  if (bannedMatches.length > 0) {
    const uniqueBanned = Array.from(new Set(bannedMatches));
    const list = uniqueBanned.slice(0, 5).join(', ') + (uniqueBanned.length > 5 ? '...' : '');
    errors.push({
      key: 'validationBanlist',
      params: { format, list }
    });
  }

  if (notLegalMatches.length > 0) {
    const uniqueNotLegal = Array.from(new Set(notLegalMatches));
    const list = uniqueNotLegal.slice(0, 5).join(', ') + (uniqueNotLegal.length > 5 ? '...' : '');
    errors.push({
      key: 'validationNotLegal',
      params: { format, list }
    });
  }

  if (restrictedMatches.length > 0) {
    const uniqueRestricted = Array.from(new Set(restrictedMatches));
    const list = uniqueRestricted.slice(0, 5).join(', ') + (uniqueRestricted.length > 5 ? '...' : '');
    errors.push({
      key: 'validationRestrictedList',
      params: { list }
    });
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/** How many copies of a card a deck of this format takes; Infinity where nothing limits it. */
export function copyLimit(card: Card, format?: string): number {
  if (!format || format === DeckFormatType.FREEFORM || isBasicLand(card)) return Infinity;
  return maxCopies(card, usesCommander(format) ? 1 : MAX_COPIES_PER_CARD);
}

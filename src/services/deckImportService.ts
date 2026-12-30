import { Card } from '../types/Card';
import { Deck, DeckFormat } from '../types/Deck';
import { DeckFormatType, DeckZone } from '../types/enums';
import { ScryfallNotFoundIdentifier } from '../types/Scryfall';
import { localizePrintings, translateCards } from '../utils/translationHelper';
import { chunksOf } from '../utils/chunksOf';
import { newId } from '../utils/id';
import { newDeckEntryId } from '../utils/deckEntry';
import { readField, toCardList, toImportedDeck, toNotFoundIdentifiers } from '../utils/typeGuards';
import {
  COLLECTION_BATCH_SIZE,
  CollectionIdentifier,
  PacingOptions,
  RequestPacer,
  collectionRequest,
  createPacer,
  fetchWithRateLimitRetry,
  pacedFetch,
  scryfallError
} from './scryfallPacing';
import { SCRYFALL_API, scryfallSearchUrl } from '../constants/urls';
import { plainText } from '../utils/plainText';

// Re-exported so the pacing primitives have one home while callers keep importing the
// import service they already talk to.
export { retryDelayFor } from './scryfallPacing';

/** Pacing knobs. Tests set them to zero; nothing in the app overrides them. */
export type ImportPacingOptions = PacingOptions;

/**
 * Reads an exported `.json` deck file. Accepts both shapes the app writes: a single deck,
 * and the array produced by "export all decks" — which was previously rejected on import,
 * so those files could be written but never read back.
 *
 * Ids are reissued so importing never overwrites a deck already in the profile. Returns
 * null if any entry is malformed: a file that half-imports is worse than one that refuses.
 */
export const parseDeckJson = (content: string): Deck[] | null => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }

  const candidates = Array.isArray(parsed) ? parsed : [parsed];
  if (candidates.length === 0) return null;

  return candidates.reduce<Deck[] | null>((decks, candidate) => {
    if (!decks) return null;
    const deck = toImportedDeck(candidate);
    if (!deck) return null;
    decks.push({ ...deck, id: newId() });
    return decks;
  }, []);
};

export interface ParseResult {
  name: string;
  quantity: number;
  set?: string;
  collector_number?: string;
  /** Optional deck zone to assign the resolved copies to (share imports set this). */
  zone?: DeckZone;
  /** Optional commander flag carried through from share imports. */
  isCommander?: boolean;
}

type Section = Pick<ParseResult, 'zone' | 'isCommander'>;

/**
 * Section labels emitted by MTG Arena / MTGO exports (any UI language), and where the cards
 * under each go; null for the ones that list no cards. They carry no quantity, so without this
 * list they would be parsed as card names. Entries must already be lowercase and accent-stripped:
 * they are compared against `normalizeHeader` output (e.g. "Compañero" arrives as "companero").
 */
const MAIN_SECTION: Section = {};
const COMMANDER_SECTION: Section = { isCommander: true };
const SIDEBOARD_SECTION: Section = { zone: DeckZone.SIDEBOARD };
// The companion starts the game in the sideboard, and Arena lists it there a second time.
const COMPANION_SECTION: Section = { zone: DeckZone.SIDEBOARD };
const SECTION_HEADERS = new Map<string, Section | null>([
  ['deck', MAIN_SECTION],
  ['mainboard', MAIN_SECTION],
  ['mazo', MAIN_SECTION],
  ['commander', COMMANDER_SECTION],
  ['comandante', COMMANDER_SECTION],
  ['sideboard', SIDEBOARD_SECTION],
  ['reserva', SIDEBOARD_SECTION],
  ['banquillo', SIDEBOARD_SECTION],
  ['companion', COMPANION_SECTION],
  ['companheiro', COMPANION_SECTION],
  ['companero', COMPANION_SECTION],
  ['maybeboard', { zone: DeckZone.MAYBEBOARD }],
  ['tokens', null],
  ['fichas', null],
  ['about', null]
]);

/** Above this a line's number is part of the card's name ("1996 World Champion"), or a slip. */
export const MAX_LINE_COPIES = 999;

const normalizeHeader = (value: string): string => plainText(value.replace(/:$/, ''));

/** The format a list says by itself: one with a commander is a Commander deck. */
export const importedFormat = (cards: { isCommander?: boolean }[]): DeckFormat =>
  cards.some((card) => card.isCommander) ? DeckFormatType.COMMANDER : DeckFormatType.FREEFORM;

/**
 * The format the deck keeps after the list is imported. A deck not saved yet starts as freeform,
 * which is no choice of the user's: then the list decides.
 */
export const formatForImport = (
  cards: { isCommander?: boolean }[],
  deckId: string | null | undefined,
  format: DeckFormat
): DeckFormat => (deckId || format !== DeckFormatType.FREEFORM ? format : '') || importedFormat(cards);

export const parseDeckText = (text: string): ParseResult[] => {
  const lines = text.split('\n');
  const parsedCards: ParseResult[] = [];
  let section: Section | null = MAIN_SECTION;
  let companion: ParseResult | undefined;

  for (let line of lines) {
    line = line.trim();
    if (!line || line.startsWith('//')) continue;

    // MTGO marks each sideboard line instead of heading a section.
    const isSideboardLine = /^SB:\s*/i.test(line);
    line = line.replace(/^SB:\s*/i, '');

    const counted = line.match(/^(\d+)[xX]?\s+(.+)$/) || line.match(/^[xX](\d+)\s+(.+)$/);
    const match = counted && Number(counted[1]) <= MAX_LINE_COPIES ? counted : null;
    let qty = 1;
    let cardName = line;

    // A line with no quantity that is a known section label is structure, not a card.
    const heading = match ? undefined : SECTION_HEADERS.get(normalizeHeader(line));
    if (heading !== undefined) {
      section = heading;
      continue;
    }
    if (section === null) continue;

    if (match) {
      qty = Number(match[1]) || 1;
      cardName = match[2].trim();
    }

    // Exports tag copies with markers like *F* (foil) or *CMDR* (commander).
    const isMarkedCommander = /\*CM(?:DR)?\*\s*$/i.test(cardName);
    cardName = cardName.replace(/\s*\*[a-zA-Z0-9]+\*\s*$/, '').trim();

    let setCode: string | undefined;
    let collectorNumber: string | undefined;

    // "(M10) 1", "[M10] 1", "(PLST) WOC-166" and "(SLD) 1011★" are all in the wild.
    const setMatch = cardName.match(/\s*[([]([A-Za-z0-9]{3,6})[)\]]\s*([A-Za-z0-9★†-]*)$/);
    if (setMatch) {
      setCode = setMatch[1].toLowerCase();
      if (setMatch[2]) collectorNumber = setMatch[2];
    } else {
      const setMatch2 = cardName.match(/\s+([A-Za-z0-9]{3,5})\s+(\d+[a-zA-Z]?)$/);
      if (setMatch2) {
        setCode = setMatch2[1].toLowerCase();
        collectorNumber = setMatch2[2];
      }
    }

    cardName = cardName.replace(/\s*[([][A-Za-z0-9]{3,6}[)\]]\s*[A-Za-z0-9★†-]*$/, '').trim();
    cardName = cardName.replace(/\s+[A-Za-z0-9]{3,5}\s+\d+[a-zA-Z]?$/, '').trim();

    if (cardName) {
      parsedCards.push({
        name: cardName,
        quantity: qty,
        set: setCode,
        collector_number: collectorNumber,
        ...(isSideboardLine ? SIDEBOARD_SECTION : isMarkedCommander ? COMMANDER_SECTION : section)
      });
    }
    if (cardName && section === COMPANION_SECTION) companion = parsedCards[parsedCards.length - 1];
  }

  const isRepeated = parsedCards.some(
    (entry) => entry !== companion && entry.zone === DeckZone.SIDEBOARD && entry.name === companion?.name
  );
  return isRepeated ? parsedCards.filter((entry) => entry !== companion) : parsedCards;
};

export interface ImportProgressData {
  isImporting: boolean;
  current: number;
  total: number;
  message: string;
}

/** Cap on extra per-name lookups so a malformed list can't fan out unbounded. */
const LOCALIZED_LOOKUP_LIMIT = 40;

// Scryfall's /cards/collection `name` identifier matches English names only, so a deck
// exported from Arena in pt never resolves there. The search endpoint does match localized
// printed names, which is why the stragglers get a second pass through it.
const resolveLocalizedName = async (name: string, lang: string, pacer: RequestPacer): Promise<Card | null> => {
  const queries = lang && lang !== 'en' ? [`!"${name}" lang:${lang}`, `"${name}" lang:${lang}`] : [`!"${name}"`];

  for (const query of queries) {
    try {
      const res = await pacedFetch(pacer, scryfallSearchUrl(query, { unique: 'cards' }));
      if (!res.ok) continue;
      const cards = toCardList(readField(await res.json(), 'data'));
      if (cards.length > 0) return cards[0];
    } catch {
      // Fall through to the next, less strict query.
    }
  }
  return null;
};

const printingKey = (set: string, collectorNumber: string) => `${set}|${collectorNumber}`.toLowerCase();

const frontFaceOf = (name: string) => name.split(/\s+\/?\/?\s+/)[0].trim();

const toIdentifier = ({ name, set, collector_number }: ParseResult): CollectionIdentifier => {
  if (set && collector_number) return { set, collector_number };
  return set ? { name, set } : { name };
};

/**
 * The cards to ask for again by name alone: a printing the list asks for by set and collector
 * number may simply not exist, while the card does.
 */
const namesToRetry = (notFound: ScryfallNotFoundIdentifier[], asked: ParseResult[]): string[] => {
  const names = notFound.map(({ name, set, collector_number }) => {
    const item =
      set && collector_number
        ? asked.find((entry) => entry.set === set && entry.collector_number === collector_number)
        : undefined;
    // A double-faced card resolves by its front face far more often than by "Front // Back".
    return frontFaceOf(item?.name || name || '')
      .replace(/\s*[([].*$/, '')
      .trim();
  });
  return [...new Set(names.filter(Boolean))];
};

/** Finds the card a line of the list asks for, by its printing or else by its name. */
const cardFinder = (originals: Card[], translated: Card[]) => {
  const byPrinting = new Map<string, Card>();
  const byName = new Map<string, Card>();

  originals.forEach(({ name, printed_name, set, collector_number }, index) => {
    const card = translated[index] || originals[index];
    if (set && collector_number) byPrinting.set(printingKey(set, collector_number), card);
    // Lists write a double-faced card as "Front // Back", as "Front / Back" or by its front alone.
    [name, name?.split('//')[0].trim(), name?.replace('//', '/'), printed_name].forEach((spelling) => {
      if (spelling) byName.set(spelling.toLowerCase(), card);
    });
  });

  return ({ name, set, collector_number }: ParseResult): Card | undefined =>
    (set && collector_number ? byPrinting.get(printingKey(set, collector_number)) : undefined) ??
    byName.get(name.toLowerCase()) ??
    (name.includes('/') ? byName.get(frontFaceOf(name.toLowerCase())) : undefined);
};

export const fetchCardsFromParsedList = async (
  parsed: ParseResult[],
  currentLang: string = 'en',
  onProgress?: (progress: ImportProgressData) => void,
  t?: (key: string, options?: Record<string, unknown>) => string,
  pacing?: ImportPacingOptions
): Promise<{ cards: Card[]; missing: string[] }> => {
  const pacer = createPacer(pacing);
  const askFor = (identifiers: CollectionIdentifier[]) =>
    fetchWithRateLimitRetry(pacer, SCRYFALL_API.cardsCollection, collectionRequest(identifiers));

  const uniqueParsed = Array.from(
    new Map(parsed.map((p) => [`${p.name}|${p.set || ''}|${p.collector_number || ''}`, p])).values()
  );
  const total = uniqueParsed.length;
  const report = (current: number, messageKey: string, params?: Record<string, unknown>) =>
    onProgress?.({ isImporting: true, current, total, message: t?.(messageKey, params) ?? '' });

  const resolvedCards: Card[] = [];
  const notFound: ScryfallNotFoundIdentifier[] = [];

  for (const [index, batch] of chunksOf(uniqueParsed, COLLECTION_BATCH_SIZE).entries()) {
    const current = index * COLLECTION_BATCH_SIZE;
    report(current, 'deck.importingCardsProgress', { current, total });

    const response = await askFor(batch.map(toIdentifier));
    if (!response.ok) throw scryfallError(response.status);

    const json: unknown = await response.json();
    resolvedCards.push(...toCardList(readField(json, 'data')));
    notFound.push(...toNotFoundIdentifiers(readField(json, 'not_found')));
  }

  if (notFound.length > 0) {
    report(total, 'deck.importingAlternativesProgress', { count: notFound.length });
    for (const batch of chunksOf(namesToRetry(notFound, uniqueParsed), COLLECTION_BATCH_SIZE)) {
      const response = await askFor(batch.map((name) => ({ name })));
      if (response.ok) resolvedCards.push(...toCardList(readField(await response.json(), 'data')));
    }
  }

  // Whatever /cards/collection still could not resolve is usually a localized name.
  const resolvedNames = new Set<string>();
  for (const card of resolvedCards) {
    // The front face too: most lists name a double-faced card by it alone.
    if (card.name) resolvedNames.add(card.name.toLowerCase()).add(card.name.split(' // ')[0].toLowerCase());
    if (card.printed_name) resolvedNames.add(card.printed_name.toLowerCase());
  }
  const unresolved = uniqueParsed.filter((item) => !resolvedNames.has(item.name.toLowerCase()));
  const lang = (currentLang || 'en').split('-')[0].toLowerCase();
  for (const item of unresolved.slice(0, LOCALIZED_LOOKUP_LIMIT)) {
    const localized = await resolveLocalizedName(item.name, lang, pacer);
    if (localized) resolvedCards.push(localized);
  }

  if (resolvedCards.length === 0) throw new Error('No cards found');

  let translatedCards = resolvedCards;
  if (currentLang !== 'en') {
    report(total, 'deck.translatingCards');
    const asked = new Set(parsed.map((item) => `${item.set}|${item.collector_number}`.toLowerCase()));
    const isAskedPrinting = (card: Card) => asked.has(`${card.set}|${card.collector_number}`.toLowerCase());
    translatedCards = await localizePrintings(
      resolvedCards,
      await translateCards(resolvedCards, currentLang),
      isAskedPrinting,
      currentLang
    );
  }

  const findCard = cardFinder(resolvedCards, translatedCards);
  const cards: Card[] = [];
  const missing = new Set<string>();

  parsed.forEach((item) => {
    const card = findCard(item);
    if (!card) {
      missing.add(item.name);
      return;
    }
    for (let copyIndex = 0; copyIndex < item.quantity; copyIndex++) {
      // Each copy is its own deck entry with its own `instanceId`. `id` stays the printing's:
      // a suffixed id made the list show an imported playset as four rows of one.
      const copy: Card = { ...card, instanceId: newDeckEntryId() };
      if (item.zone) copy.zone = item.zone;
      if (item.isCommander) copy.isCommander = true;
      cards.push(copy);
    }
  });

  return { cards, missing: [...missing] };
};

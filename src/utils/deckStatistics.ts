import { Card } from '../types/Card';
import { cardColors, frontTypeLine, oracleTextOf } from './cardFaces';
import { BASIC_LAND_NAMES, MIN_DECK_SIZE, COMMANDER_DECK_SIZE } from '../constants';

type StatFilterType = 'cmc' | 'color' | 'type';

export type ManaColor = 'W' | 'U' | 'B' | 'R' | 'G' | 'C';
export const MANA_COLORS: readonly ManaColor[] = ['W', 'U', 'B', 'R', 'G', 'C'];

export const MANA_COLOR_TO_BASIC_LAND: Record<ManaColor, string> = {
  W: 'Plains',
  U: 'Island',
  B: 'Swamp',
  R: 'Mountain',
  G: 'Forest',
  C: 'Wastes'
};

export interface StatFilter {
  type: StatFilterType;
  value: string | number;
}

// Front face only: Scryfall joins both faces of a double-faced card into one top-level
// `type_line` with "//", so a creature that transforms into a land reads as
// "Creature ... // Land" and would count as a land while it is still cast as a creature.
export function isLandCard(card: Card): boolean {
  const typeLine = (card.card_faces?.[0]?.type_line ?? card.type_line ?? '').toLowerCase();
  return typeLine.includes('land');
}

const BASIC_TYPE_COLOR: Record<string, ManaColor> = {
  plains: 'W',
  island: 'U',
  swamp: 'B',
  mountain: 'R',
  forest: 'G'
};

const colorsOfBasicTypes = (text: string): ManaColor[] =>
  Object.keys(BASIC_TYPE_COLOR)
    .filter((name) => new RegExp(`\\b${name}\\b`, 'i').test(text))
    .map((name) => BASIC_TYPE_COLOR[name]);

/** What a land that fetches another can find: "a Island or Mountain card", or any basic. */
function fetchedColors(card: Card): ManaColor[] {
  const search = /search your library for ([^.]*)/i.exec(oracleTextOf(card))?.[1];
  if (!search) return [];
  const named = colorsOfBasicTypes(search);
  return named.length === 0 && /\bbasic land\b/i.test(search) ? ['W', 'U', 'B', 'R', 'G'] : named;
}

// Scryfall says what a land makes in `produced_mana`; the rest is for the lands without it: a
// fetchland, and the basics this app makes itself, matched by printed name because a localized
// deck never says "Plains". A conditional producer still counts.
export function landProducedColors(card: Card): ManaColor[] {
  if (!isLandCard(card)) return [];

  const { produced_mana: produced } = card;
  if (produced?.length) return MANA_COLORS.filter((color) => produced.includes(color));
  const known = [colorsOfBasicTypes(frontTypeLine(card)), fetchedColors(card)].find((colors) => colors.length > 0);
  if (known) return known;

  const name = card.name.toLowerCase();
  if (name.includes('plains') || name.includes('planície')) return ['W'];
  if (name.includes('island') || name.includes('ilha')) return ['U'];
  if (name.includes('swamp') || name.includes('pântano')) return ['B'];
  if (name.includes('mountain') || name.includes('montanha')) return ['R'];
  if (name.includes('forest') || name.includes('floresta')) return ['G'];
  if (name.includes('wastes') || name.includes('ermo')) return ['C'];

  if (card.color_identity?.length) {
    return card.color_identity.filter((color): color is ManaColor => MANA_COLORS.includes(color as ManaColor));
  }

  const oracleText = card.oracle_text?.toLowerCase() || '';
  if (!oracleText) return [];
  return MANA_COLORS.filter((color) => oracleText.includes(`{t}: add {${color.toLowerCase()}}`));
}

// Scryfall leaves the top-level `mana_cost` empty for double-faced cards, so pip
// requirements have to be read per face. A land face never contributes: lands produce
// mana, they don't require it.
function combinedNonLandManaCost(card: Card): string {
  if (card.mana_cost) return card.mana_cost;
  if (!card.card_faces?.length) return '';
  return card.card_faces
    .filter((face) => !face.type_line?.toLowerCase().includes('land'))
    .map((face) => face.mana_cost || '')
    .join(' ');
}

export interface DeckStatistics {
  averageConvertedManaCost: string;
  convertedManaCostCounts: Record<number | string, number>;
  /** The creatures among them, for the curve's two parts. */
  creatureManaCostCounts: Record<number | string, number>;
  maximumConvertedManaCostCount: number;
  colorDistributionCounts: Record<string, number>;
  totalColorsOccurrenceCount: number;
  cardTypeCounts: Record<string, number>;
  rarityCounts: Record<string, number>;
  totalCards: number;
  /** The cards a hand is drawn from: a commander starts in the command zone. */
  librarySize: number;
  suggestedBasicLandCounts: Record<string, number>;
  neededBasicLands: number;
  targetTotalLands: number;
  /**
   * Basic + non-basic. Reconcile against this, never against `cardTypeCounts.land`, whose
   * else-if chain files "Artifact Land" under artifact and "Creature — Land" under creature.
   */
  totalLands: number;
  totalNonBasicCards: number;
  finalDeckSize: number;
  targetDeckLimit: keyof typeof LAND_FORMULA;
  removeCount: number;
  totalUsdPrice: number;
  totalEurPrice: number;
  mostExpensiveCards: Card[];
  manaColorSymbolCounts: Record<ManaColor, number>;
  landColorCounts: Record<ManaColor, number>;
}

/** The colors a card adds to the color bars: C for a colorless spell, none for a colorless land. */
function statColors(card: Card): string[] {
  const colors = cardColors(card).filter((color) => 'WUBRG'.includes(color));
  if (colors.length > 0) return colors;
  return isLandCard(card) ? [] : ['C'];
}

/** The one bar of the type chart a card counts in: an artifact creature is a creature. */
const STAT_TYPES = ['creature', 'instant', 'sorcery', 'enchantment', 'artifact', 'planeswalker', 'battle', 'land'];
const statType = (card: Card): string | undefined => STAT_TYPES.find((type) => frontTypeLine(card).includes(type));

export function filterCardsByStat(currentDeck: Card[], activeFilter: StatFilter | null): Card[] {
  if (!activeFilter) return [];
  // The same reading that counted each bar, so a bar opens exactly the cards it counts.
  return currentDeck.filter((card) => {
    if (activeFilter.type === 'color') return statColors(card).includes(String(activeFilter.value));
    if (activeFilter.type === 'type') return statType(card) === activeFilter.value;
    if (isLandCard(card) || card.isCommander) return false;
    const cost = Math.floor(card.cmc || 0);
    return activeFilter.value === '7+' ? cost >= 7 : String(cost) === String(activeFilter.value);
  });
}

// Largest-remainder (Hamilton) apportionment, so the parts add up to the whole exactly.
function allocateLandsByPips(
  pipCounts: Record<ManaColor, number>,
  activeColors: readonly ManaColor[],
  landsToAllocate: number
): Partial<Record<ManaColor, number>> {
  const allocations: Partial<Record<ManaColor, number>> = {};
  if (landsToAllocate <= 0 || activeColors.length === 0) return allocations;

  if (landsToAllocate < activeColors.length) {
    [...activeColors]
      .sort((a, b) => pipCounts[b] - pipCounts[a])
      .slice(0, landsToAllocate)
      .forEach((color) => {
        allocations[color] = 1;
      });
    return allocations;
  }

  const totalPips = activeColors.reduce((sum, color) => sum + pipCounts[color], 0);

  const quotas = activeColors.map((color) => {
    const quota = (pipCounts[color] / totalPips) * landsToAllocate;
    return { color, quota, lands: Math.floor(quota) };
  });
  let remaining = landsToAllocate - quotas.reduce((sum, q) => sum + q.lands, 0);
  [...quotas]
    .sort((a, b) => b.quota - b.lands - (a.quota - a.lands))
    .forEach((entry) => {
      if (remaining > 0) {
        entry.lands += 1;
        remaining -= 1;
      }
    });

  // A used color can never end at zero sources: without one, its spells are uncastable.
  quotas.forEach((zeroed) => {
    if (zeroed.lands > 0) return;
    const donor = quotas.reduce((max, q) => (q.lands > max.lands ? q : max), quotas[0]);
    if (donor.lands > 1) {
      donor.lands -= 1;
      zeroed.lands += 1;
    }
  });

  quotas.forEach((entry) => {
    allocations[entry.color] = entry.lands;
  });
  return allocations;
}

function isBasicLandCard(card: Card): boolean {
  // "Basic Snow Land" too: Scryfall puts the supertype between the two words.
  return /\bbasic\b.*\bland\b/i.test(card.type_line ?? '') || BASIC_LAND_NAMES.includes(card.name);
}

/**
 * Frank Karsten's fit over tournament decks: how many lands a deck of this size wants, by the
 * average mana value of its nonland cards. Cheap card draw and mana also lower it (0.28 each);
 * the app does not count those, and the panel says so.
 */
export const LAND_FORMULA = {
  [MIN_DECK_SIZE]: { base: 19.59, perMana: 1.9 },
  [COMMANDER_DECK_SIZE]: { base: 31.42, perMana: 3.13 }
} as const;

export function computeDeckStatistics(currentDeck: Card[]): DeckStatistics {
  const nonLandCards = currentDeck.filter((card) => !isLandCard(card) && !card.isCommander);
  // A Commander deck still being built is measured against its 100 cards, not the ones it has.
  const targetDeckLimit =
    currentDeck.length >= 80 || currentDeck.some((card) => card.isCommander) ? COMMANDER_DECK_SIZE : MIN_DECK_SIZE;
  const landFormula = LAND_FORMULA[targetDeckLimit];

  const totalConvertedManaCost = nonLandCards.reduce((sum, card) => sum + (card.cmc || 0), 0);
  const averageConvertedManaCost =
    nonLandCards.length > 0 ? (totalConvertedManaCost / nonLandCards.length).toFixed(2) : '0.00';

  const convertedManaCostCounts: Record<number | string, number> = {
    0: 0,
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    '7+': 0
  };

  nonLandCards.forEach((card) => {
    const manaCostValue = Math.floor(card.cmc || 0);
    if (manaCostValue >= 7) {
      convertedManaCostCounts['7+'] += 1;
    } else if (manaCostValue in convertedManaCostCounts) {
      convertedManaCostCounts[manaCostValue] += 1;
    } else {
      convertedManaCostCounts[0] += 1;
    }
  });

  const creatureManaCostCounts = Object.fromEntries(Object.keys(convertedManaCostCounts).map((cost) => [cost, 0]));
  nonLandCards.forEach((card) => {
    if (!/\bCreature\b/.test((card.type_line ?? '').split('//')[0])) return;
    const cost = Math.floor(card.cmc || 0);
    creatureManaCostCounts[cost >= 7 ? '7+' : cost] += 1;
  });

  const maximumConvertedManaCostCount = Math.max(...Object.values(convertedManaCostCounts), 1);

  const colorDistributionCounts: Record<string, number> = {
    W: 0,
    U: 0,
    B: 0,
    R: 0,
    G: 0,
    C: 0
  };

  currentDeck.forEach((card) => {
    for (const color of statColors(card)) colorDistributionCounts[color] += 1;
  });

  const totalColorsOccurrenceCount = Object.values(colorDistributionCounts).reduce((sum, count) => sum + count, 0) || 1;

  const cardTypeCounts: Record<string, number> = Object.fromEntries(STAT_TYPES.map((type) => [type, 0]));
  currentDeck.forEach((card) => {
    const type = statType(card);
    if (type) cardTypeCounts[type] += 1;
  });

  const rarityCounts: Record<string, number> = { common: 0, uncommon: 0, rare: 0, mythic: 0 };
  currentDeck.forEach((card) => {
    const rarity = (card.rarity || '').toLowerCase();
    if (rarity in rarityCounts) rarityCounts[rarity] += 1;
  });

  // Generic ({2}, {X}) and snow ({S}) costs are excluded on purpose: any land pays them,
  // so counting them would skew the colors the mana base is built for. So are Phyrexian ones,
  // paid with life; "{2/W}" counts, as a deck that runs it means to pay the W.
  const manaColorSymbolCounts: Record<ManaColor, number> = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0 };
  nonLandCards.forEach((card) => {
    const manaCostSymbolMatches = combinedNonLandManaCost(card).match(/\{(?:[WUBRGC2]\/)?[WUBRGC]\}/g) || [];
    manaCostSymbolMatches.forEach((manaSymbol) => {
      MANA_COLORS.forEach((manaColor) => {
        if (manaSymbol.includes(manaColor)) {
          manaColorSymbolCounts[manaColor] += 1;
        }
      });
    });
  });

  const totalManaColorSymbols = Object.values(manaColorSymbolCounts).reduce((a, b) => a + b, 0);
  const activeManaColors = MANA_COLORS.filter((color) => manaColorSymbolCounts[color] > 0);

  const targetTotalLands =
    nonLandCards.length === 0
      ? 0
      : Math.round(landFormula.base + (landFormula.perMana * totalConvertedManaCost) / nonLandCards.length);

  const existingNonBasicLandCount = currentDeck.filter((card) => isLandCard(card) && !isBasicLandCard(card)).length;
  const existingBasicLandCount = currentDeck.filter(isBasicLandCard).length;

  // Applying the suggestion adds to the deck instead of replacing it (see useSuggestedLands),
  // so discounting the basics already there is what makes a second apply a no-op and flips
  // the panel to "lands already sufficient" instead of offering the same +N again.
  const neededBasicLands = Math.max(0, targetTotalLands - existingNonBasicLandCount - existingBasicLandCount);

  const totalNonBasicCards = currentDeck.filter((card) => !isBasicLandCard(card)).length;
  const finalDeckSize = currentDeck.length + neededBasicLands;
  const removeCount = Math.max(0, finalDeckSize - targetDeckLimit);

  const suggestedBasicLandCounts: Record<string, number> = {
    Plains: 0,
    Island: 0,
    Swamp: 0,
    Mountain: 0,
    Forest: 0,
    Wastes: 0
  };

  if (neededBasicLands > 0 && totalManaColorSymbols > 0) {
    const allocations = allocateLandsByPips(manaColorSymbolCounts, activeManaColors, neededBasicLands);
    activeManaColors.forEach((color) => {
      suggestedBasicLandCounts[MANA_COLOR_TO_BASIC_LAND[color]] = allocations[color] ?? 0;
    });
  } else if (neededBasicLands > 0) {
    // Every spell costs pure generic, so any land works and Wastes is the neutral pick.
    suggestedBasicLandCounts['Wastes'] = neededBasicLands;
  }

  const landColorCounts: Record<ManaColor, number> = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0 };
  currentDeck.forEach((card) => {
    landProducedColors(card).forEach((color) => {
      landColorCounts[color] += 1;
    });
  });

  let totalUsdPrice = 0;
  let totalEurPrice = 0;
  currentDeck.forEach((card) => {
    const usdPriceValue = card.prices?.usd ? parseFloat(card.prices.usd) : 0;
    const eurPriceValue = card.prices?.eur ? parseFloat(card.prices.eur) : 0;
    totalUsdPrice += usdPriceValue;
    totalEurPrice += eurPriceValue;
  });

  // Deduped by name so a playset of one expensive card doesn't fill every slot.
  const seenExpensiveNames = new Set<string>();
  const mostExpensiveCards = [...currentDeck]
    .filter((card) => card.prices?.usd)
    .sort((a, b) => parseFloat(b.prices!.usd!) - parseFloat(a.prices!.usd!))
    .filter((card) => {
      if (seenExpensiveNames.has(card.name)) return false;
      seenExpensiveNames.add(card.name);
      return true;
    })
    .slice(0, 5);

  return {
    averageConvertedManaCost,
    convertedManaCostCounts,
    creatureManaCostCounts,
    maximumConvertedManaCostCount,
    colorDistributionCounts,
    totalColorsOccurrenceCount,
    cardTypeCounts,
    rarityCounts,
    totalCards: currentDeck.length,
    librarySize: currentDeck.filter((card) => !card.isCommander).length,
    suggestedBasicLandCounts,
    neededBasicLands,
    targetTotalLands,
    totalLands: existingNonBasicLandCount + existingBasicLandCount,
    totalNonBasicCards,
    finalDeckSize,
    targetDeckLimit,
    removeCount,
    totalUsdPrice,
    totalEurPrice,
    mostExpensiveCards,
    manaColorSymbolCounts,
    landColorCounts
  };
}

// Binomial coefficient "n choose r", multiplicative so a 100-card deck never hits
// the overflow a factorial version would.
function combinations(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  const k = Math.min(r, n - r);
  let result = 1;
  for (let i = 0; i < k; i++) {
    result = (result * (n - i)) / (i + 1);
  }
  return result;
}

/** One entry per land count from 0 to min(handSize, landCount), each holding P(exactly that many). */
export function landDrawProbabilities(
  deckSize: number,
  landCount: number,
  handSize = 7
): { lands: number; prob: number }[] {
  if (deckSize < handSize || handSize <= 0 || landCount < 0) return [];
  const denominator = combinations(deckSize, handSize);
  if (denominator === 0) return [];

  const maxLands = Math.min(handSize, landCount);
  const distribution: { lands: number; prob: number }[] = [];
  for (let k = 0; k <= maxLands; k++) {
    const prob = (combinations(landCount, k) * combinations(deckSize - landCount, handSize - k)) / denominator;
    distribution.push({ lands: k, prob });
  }
  return distribution;
}

export function hypergeometricExactly(population: number, successes: number, draws: number, k: number): number {
  if (population <= 0 || draws <= 0 || draws > population) return 0;
  if (successes < 0 || successes > population) return 0;
  if (k < 0 || k > successes || k > draws) return 0;
  const denominator = combinations(population, draws);
  if (denominator === 0) return 0;
  return (combinations(successes, k) * combinations(population - successes, draws - k)) / denominator;
}

export function hypergeometricAtLeast(population: number, successes: number, draws: number, k: number): number {
  if (k <= 0) return population > 0 && draws > 0 && draws <= population ? 1 : 0;
  const upper = Math.min(draws, successes);
  let cumulative = 0;
  for (let i = k; i <= upper; i++) {
    cumulative += hypergeometricExactly(population, successes, draws, i);
  }
  return Math.min(1, cumulative);
}

// Opening 7 plus one card per draw step. On the play there is no turn-1 draw, which is
// the whole difference between the two curves.
export function cardsSeenByTurn(turn: number, onPlay = true): number {
  const safeTurn = Math.max(1, Math.floor(turn));
  return 7 + (onPlay ? safeTurn - 1 : safeTurn);
}

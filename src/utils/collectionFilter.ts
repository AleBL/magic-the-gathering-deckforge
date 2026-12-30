import { Card } from '../types/Card';
import { SearchFilters } from '../types';
import { plainText } from './plainText';

// The search tab sends these filters to Scryfall; the collection works offline against
// IndexedDB and has to reimplement them. A filter with no local equivalent is left out of the
// panel instead of being silently ignored: oracle tags exist only server-side, and `keyword`
// matches rules text here because the stored card carries no curated `keywords` array.

/** `4`, `>=4`, `<2`, `>3`, and `7+` for that much or more. Returns null when the input is not a usable comparison. */
export function parseComparison(raw: string): { op: string; value: number } | null {
  const match = raw.trim().match(/^(>=|<=|>|<|=)?\s*(\d+)(\+)?$/);
  if (!match) return null;
  return { op: match[3] ? '>=' : match[1] || '=', value: Number(match[2]) };
}

function compare(actual: number, op: string, expected: number): boolean {
  switch (op) {
    case '>':
      return actual > expected;
    case '<':
      return actual < expected;
    case '>=':
      return actual >= expected;
    case '<=':
      return actual <= expected;
    default:
      return actual === expected;
  }
}

/** Power/toughness are strings on purpose: `*` and `1+*` are real values and never numeric. */
function matchesStat(raw: string, value: string | undefined): boolean {
  if (raw.trim() === '*') return value?.includes('*') ?? false;
  const wanted = parseComparison(raw);
  if (!wanted) return true;
  const actual = Number(value);
  if (!Number.isFinite(actual)) return false;
  return compare(actual, wanted.op, wanted.value);
}

const textOf = (card: Card): string =>
  // The printed text too: a reader in Portuguese searches for "voar", not "flying".
  [card, ...(card.card_faces ?? [])]
    .flatMap((side) => [side.oracle_text, side.printed_text])
    .filter(Boolean)
    .join(' ');

const typeLineOf = (card: Card): string =>
  [card.type_line, ...(card.card_faces ?? []).map((face) => face.type_line)].filter(Boolean).join(' ').toLowerCase();

/** Restricted is playable, one copy a deck. */
const PLAYABLE = new Set(['legal', 'restricted']);

export function matchesFilters(card: Card, filters: SearchFilters): boolean {
  if (filters.rarity && card.rarity !== filters.rarity) return false;

  if (filters.format && !PLAYABLE.has(card.legalities?.[filters.format as keyof typeof card.legalities] ?? ''))
    return false;

  if (filters.colors.length > 0) {
    const faces = card.card_faces?.flatMap((face) => face.colors ?? []);
    const cardColors = card.colors ?? (faces?.length ? faces : (card.color_identity ?? []));
    // Colorless is its own thing: it means "no colored mana", not "any of these colors".
    if (filters.colors.includes('C')) {
      if (cardColors.length > 0) return false;
      // All of them, as the same panel means in the search tab.
    } else if (!filters.colors.every((color) => cardColors.includes(color))) {
      return false;
    }
  }

  if (filters.types.length > 0) {
    const line = typeLineOf(card);
    if (!filters.types.some((type) => line.includes(type.toLowerCase()))) return false;
  }

  if (filters.cmc) {
    const wanted = parseComparison(filters.cmc);
    if (wanted && !compare(Math.floor(card.cmc ?? 0), wanted.op, wanted.value)) return false;
  }

  const [wanted, unwanted, keyword] = [filters.text, filters.excludeText, filters.keyword].map(plainText);
  if (wanted || unwanted || keyword) {
    const text = plainText(textOf(card));
    if (!text.includes(wanted) || !text.includes(keyword)) return false;
    if (unwanted && text.includes(unwanted)) return false;
  }

  if (filters.power && !matchesStat(filters.power, card.power)) return false;
  if (filters.toughness && !matchesStat(filters.toughness, card.toughness)) return false;

  return true;
}

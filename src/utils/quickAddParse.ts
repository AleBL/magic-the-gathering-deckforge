import { CollectionCsvRow } from '../services/collectionCsv';

export interface QuickAddParse {
  rows: CollectionCsvRow[];
  /** Lines that are neither blank nor "set number", echoed back so nothing is dropped silently. */
  invalid: string[];
}

// Optional leading count ("4 mh3 123", "4x mh3 123"), set code, collector number, optional trailing
// count ("mh3 123 x4"). The number may carry letters, a star or a dagger (promos and variants) and a
// prefix ("T3", "A25-141", "2022-2"). A set code is never only digits, nor a number only "x4": those are counts.
const LINE = /^(?:(\d+)\s*x?\s+)?(?=\d*[a-z])([a-z0-9]{2,6})\s+(?!x\d+$)([a-z0-9]*-?\d+[a-z★†]*)(?:\s+x?(\d+)x?)?$/i;

// Scryfall matches the number's case. A lone letter or a dashed prefix is always upper case there; longer
// prefixes without a dash are lower case ("bk137", the championship decks).
const PREFIX = /^(?:[a-z0-9]+-|[a-z](?=\d))/i;

/** Parses the quick-add box: one printing per line, by set code and collector number. */
export function parseQuickAdd(text: string): QuickAddParse {
  const rows: CollectionCsvRow[] = [];
  const invalid: string[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const match = LINE.exec(line);
    if (!match) {
      invalid.push(line);
      continue;
    }
    const [, leading, set, number, trailing] = match;
    const collectorNumber = number.replace(PREFIX, (prefix) => prefix.toUpperCase());
    const quantity = Math.max(1, Number(leading ?? trailing ?? 1));
    rows.push({
      name: `${set.toUpperCase()} ${collectorNumber}`,
      set: set.toLowerCase(),
      collectorNumber,
      quantity,
      wishlist: false
    });
  }
  return { rows, invalid };
}

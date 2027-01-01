import { printingKey } from './printingKey';
import { Card } from '../types/Card';
import { DeckVersion } from '../types/Deck';
import { DeckZone } from '../types/enums';
import { zoneOf } from './deckEntry';

export type DeckVersionChangeType =
  'added' | 'removed' | 'increased' | 'decreased' | 'printing' | 'moved' | 'commander' | 'renamed' | 'format';

export interface DeckVersionChange {
  type: DeckVersionChangeType;
  /** Card name, or the deck name for `renamed`. */
  name: string;
  from?: string | number;
  to?: string | number;
}

interface CardEntry {
  count: number;
  zones: Map<DeckZone, number>;
  printing: string;
  isCommander: boolean;
}

/** Groups a flat card list by name, tracking copies, printing and commander flag. */
function groupByName(cards: Card[]): Map<string, CardEntry> {
  const map = new Map<string, CardEntry>();
  for (const card of cards) {
    const printing = printingKey(card.set, card.collector_number);
    const zone = zoneOf(card);
    const existing = map.get(card.name);
    if (existing) {
      existing.count += 1;
      existing.zones.set(zone, (existing.zones.get(zone) ?? 0) + 1);
      existing.isCommander = existing.isCommander || !!card.isCommander;
    } else {
      map.set(card.name, { count: 1, zones: new Map([[zone, 1]]), printing, isCommander: !!card.isCommander });
    }
  }
  return map;
}

type VersionContent = Pick<DeckVersion, 'name' | 'cards'> & Partial<Pick<DeckVersion, 'format'>>;

/** The first zone that gained (1) or lost (-1) copies of a card between two snapshots. */
const zoneThat = (moved: 1 | -1, a: CardEntry, b: CardEntry): DeckZone | undefined =>
  Object.values(DeckZone).find((zone) => moved * ((b.zones.get(zone) ?? 0) - (a.zones.get(zone) ?? 0)) > 0);

/**
 * Describes everything that changed between two snapshots: cards added or
 * removed, copy counts up or down, a swapped printing, commander changes and
 * deck renames, copies moved to another zone, and the format. Returns an empty array when the snapshots are equivalent.
 */
export function diffDeckVersions(previous: VersionContent, next: VersionContent): DeckVersionChange[] {
  const changes: DeckVersionChange[] = [];

  if (previous.name !== next.name) {
    changes.push({ type: 'renamed', name: next.name, from: previous.name, to: next.name });
  }

  if (previous.format && next.format && previous.format !== next.format) {
    changes.push({ type: 'format', name: next.name, from: previous.format, to: next.format });
  }

  const before = groupByName(previous.cards);
  const after = groupByName(next.cards);

  for (const name of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(name);
    const b = after.get(name);

    if (!a && b) {
      changes.push({ type: 'added', name, to: b.count });
      continue;
    }
    if (a && !b) {
      changes.push({ type: 'removed', name, from: a.count });
      continue;
    }
    if (!a || !b) continue;

    if (b.count > a.count) changes.push({ type: 'increased', name, from: a.count, to: b.count });
    else if (b.count < a.count) changes.push({ type: 'decreased', name, from: a.count, to: b.count });

    const from = zoneThat(-1, a, b);
    const to = zoneThat(1, a, b);
    if (from && to) changes.push({ type: 'moved', name, from, to });

    if (a.printing !== b.printing) {
      changes.push({ type: 'printing', name, from: a.printing, to: b.printing });
    }
    if (a.isCommander !== b.isCommander) {
      changes.push({ type: 'commander', name, from: String(a.isCommander), to: String(b.isCommander) });
    }
  }

  return changes;
}

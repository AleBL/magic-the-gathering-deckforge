import { Card } from '../types/Card';
import { Deck } from '../types/Deck';
import { DeckZone } from '../types/enums';
import { zoneOf } from './deckEntry';

// `<count> <name> (<SET>) <collector_number>`, the line MTG Arena and MTGO read. The set needs the
// collector number: half of that tail makes the line invalid for them.
const cardLines = (cards: Card[], prefix = ''): string[] => {
  const counts = new Map<string, { count: number; card: Card }>();
  for (const card of cards) {
    const key = `${card.name}|${card.set ?? ''}|${card.collector_number ?? ''}`;
    const existing = counts.get(key);
    if (existing) existing.count += 1;
    else counts.set(key, { count: 1, card });
  }
  return Array.from(counts.values()).map(({ count, card }) => {
    const printing = card.set && card.collector_number ? ` (${card.set.toUpperCase()}) ${card.collector_number}` : '';
    return `${prefix}${count} ${card.name}${printing}`;
  });
};

export const inZone = (cards: Card[], zone: DeckZone): Card[] =>
  cards.filter((card) => !card.isCommander && zoneOf(card) === zone);

const underHeadings = (sections: [heading: string, cards: Card[]][]): string => {
  const filled = sections.filter(([, cards]) => cards.length > 0);
  // A main deck alone needs no heading, and every site takes a bare list.
  if (filled.length === 1 && filled[0][0] === 'Deck') return cardLines(filled[0][1]).join('\n');
  return filled.map(([heading, cards]) => [heading, ...cardLines(cards)].join('\n')).join('\n\n');
};

const playedSections = (cards: Card[]): [string, Card[]][] => [
  ['Commander', cards.filter((card) => card.isCommander)],
  ['Deck', inZone(cards, DeckZone.MAIN)],
  ['Sideboard', inZone(cards, DeckZone.SIDEBOARD)]
];

/** What MTG Arena imports. The maybeboard and the tokens stay out: Arena has no place for them. */
export const deckToArenaText = (cards: Card[]): string => underHeadings(playedSections(cards));

/** The list to read or to paste in a site, the maybeboard included. */
export const deckToListText = (cards: Card[]): string =>
  underHeadings([...playedSections(cards), ['Maybeboard', inZone(cards, DeckZone.MAYBEBOARD)]]);

/** The `.dec` file: a header, the deck, and each sideboard line marked `SB:`. */
export function deckToDecText(deck: Deck): string {
  const lines = [
    ...cardLines(deck.cards.filter((card) => card.isCommander)),
    ...cardLines(inZone(deck.cards, DeckZone.MAIN)),
    ...cardLines(inZone(deck.cards, DeckZone.SIDEBOARD), 'SB: ')
  ];
  return `// ${deck.name}\n// Format: ${deck.format}\n\n${lines.map((line) => `${line}\n`).join('')}`;
}

/**
 * File name for an exported deck. The escaping matters: the previous `/\\s+/` matched a
 * literal backslash followed by an `s`, so every name kept its spaces instead of losing them.
 */
export function deckExportFileName(deck: Deck, extension: string): string {
  return `${deck.name.replace(/\s+/g, '_')}.${extension}`;
}

import { Card } from '../types/Card';
import { PlaytestCard } from '../types/Playtest';
import { landProducedColors } from './deckStatistics';

/**
 * What one permanent taps for: a list of colors for each mana it makes ("{C}{C}" is two).
 * shortcut: lands and artifacts only, a mana creature may have come this turn; count it when the table tracks that.
 */
function manaOf(card: Card): string[][] {
  const type = (card.type_line ?? '').split('//')[0];
  if (!/\b(Land|Artifact)\b/.test(type) || /\bCreature\b/.test(type)) return [];
  // A fetchland makes no mana itself, so only a basic is read without Scryfall's list.
  const colors = card.produced_mana ?? (/\bBasic\b/.test(type) ? landProducedColors(card) : []);
  if (colors.length === 0) return [];
  const made = /\bAdd ((?:\{[^}]+\})+)/i.exec(card.oracle_text ?? '')?.[1].match(/\{/g)?.length ?? 1;
  return Array.from({ length: made }, () => colors);
}

/** The mana still to be made this turn: one entry per mana, with the colors it can be. */
export function availableMana(battlefield: PlaytestCard[]): string[][] {
  return battlefield.filter((entry) => !entry.isTapped && !entry.isFaceDown).flatMap(({ card }) => manaOf(card));
}

/** Whether each colored symbol gets a mana of its own: one it holds is given up if that symbol can move on. */
export function coversPips(pips: string[][], mana: string[][]): boolean {
  const claimed = new Map<number, number>();
  const claim = (pip: number, tried: Set<number>): boolean =>
    mana.some((colors, index) => {
      if (tried.has(index) || !pips[pip].some((color) => colors.includes(color))) return false;
      tried.add(index);
      const holder = claimed.get(index);
      if (holder !== undefined && !claim(holder, tried)) return false;
      claimed.set(index, pip);
      return true;
    });
  return pips.every((_, pip) => claim(pip, new Set()));
}

/** Whether the mana pays a cost: X is zero, and a Phyrexian symbol is paid with life. */
export function canPay(cost: string, mana: string[][]): boolean {
  let generic = 0;
  const pips: string[][] = [];
  for (const [, symbol] of cost.matchAll(/\{([^}]+)\}/g)) {
    if (/^\d+$/.test(symbol)) generic += Number(symbol);
    else if (!/^[XYZ]$/.test(symbol) && !symbol.includes('P')) pips.push(symbol.split('/'));
  }
  return pips.length + generic <= mana.length && coversPips(pips, mana);
}

/** Whether any face of a card in hand can be cast with this mana. */
export function canCast(card: Card, mana: string[][]): boolean {
  const costs = card.mana_cost ? card.mana_cost.split(' // ') : (card.card_faces ?? []).map((face) => face.mana_cost);
  return costs.some((cost) => Boolean(cost) && canPay(cost as string, mana));
}

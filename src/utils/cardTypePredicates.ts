import { Card } from '../types/Card';

export function isLandCard(card: Card): boolean {
  return (card.type_line?.toLowerCase() ?? '').includes('land');
}

/** An instant or sorcery by the face it is cast as: it resolves and goes to the graveyard. */
export function isInstantOrSorcery(card: Card): boolean {
  const front = (card.type_line ?? '').split('//')[0].toLowerCase();
  return /\b(instant|sorcery)\b/.test(front);
}

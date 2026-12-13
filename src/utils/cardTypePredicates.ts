import { Card } from '../types/Card';

export function isLandCard(card: Card): boolean {
  return (card.type_line?.toLowerCase() ?? '').includes('land');
}

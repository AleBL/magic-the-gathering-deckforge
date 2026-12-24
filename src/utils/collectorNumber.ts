import { Card } from '../types/Card';

/** Filing order inside a set. The number is a string with letters in it ("123a", "A-12", "★7"). */
export const byCollectorNumber = (a: Card, b: Card) =>
  (a.collector_number ?? '').localeCompare(b.collector_number ?? '', undefined, { numeric: true });

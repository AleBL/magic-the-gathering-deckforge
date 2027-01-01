/** One printing of a card, the same key whatever the letter case it was written in. */
export const printingKey = (set?: string, collectorNumber?: string): string =>
  `${set ?? ''}|${collectorNumber ?? ''}`.toLowerCase();

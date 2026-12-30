import { useEffect, useState } from 'react';
import { Card } from '../../types/Card';
import { EnglishPrices, knownEnglishPrices, loadEnglishPrices, needsEnglishPrice } from '../../services/printingPrices';

const collect = (cards: Card[]): ReadonlyMap<string, EnglishPrices | null> => {
  const prices = new Map<string, EnglishPrices | null>();
  for (const card of cards) {
    const known = knownEnglishPrices(card);
    if (known !== undefined) prices.set(card.id, known);
  }
  return prices;
};

/**
 * English prices for the search results that have none of their own, by card id. A card is
 * absent while its price is being asked for, and `null` when there is no English printing.
 * Each new page asks only for the printings not asked for before.
 */
export function useEnglishPrices(cards: Card[]): ReadonlyMap<string, EnglishPrices | null> {
  const [prices, setPrices] = useState<ReadonlyMap<string, EnglishPrices | null>>(() => collect(cards));

  useEffect(() => {
    let cancelled = false;
    if (!cards.some(needsEnglishPrice)) return undefined;
    void loadEnglishPrices(cards).then(() => {
      if (!cancelled) setPrices(collect(cards));
    });
    return () => {
      cancelled = true;
    };
  }, [cards]);

  return prices;
}

import { useCallback, useMemo, useState } from 'react';
import { EMPTY_SEARCH_FILTERS } from '../constants';
import { SearchFilters } from '../types';
import { Card } from '../types/Card';
import { CollectionEntry } from '../types/Collection';
import { localizedCardName } from '../utils/cardFaces';
import { matchesFilters } from '../utils/collectionFilter';
import { plainText } from '../utils/plainText';

/** What the collection is narrowed by: the search tab's filters, a name and one set. */
export function useCollectionFilters(entries: CollectionEntry[]) {
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_SEARCH_FILTERS);
  const [name, setName] = useState('');
  const [setCode, setSetCode] = useState('');

  const matchesCard = useCallback(
    (card: Card) => {
      // The search tab turns these filters into a Scryfall query; here the cards are already in
      // hand, so the same predicates are applied locally and the tab keeps working offline.
      if (!matchesFilters(card, filters)) return false;
      // Printed name too, so a localised collection is searched by what is on the card.
      const term = plainText(name);
      return !term || [card.name, localizedCardName(card)].some((spelling) => plainText(spelling).includes(term));
    },
    [filters, name]
  );

  const matching = useMemo(
    () => entries.filter((entry) => (!setCode || entry.set === setCode) && matchesCard(entry.card)),
    [entries, setCode, matchesCard]
  );

  return { filters, setFilters, name, setName, setCode, setSetCode, matchesCard, matching };
}

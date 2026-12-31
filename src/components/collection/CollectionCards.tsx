import { RefObject, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { CollectionView } from '../../hooks/useCollection';
import { useDeckUses } from '../../hooks/useDeckUses';
import { CardSize } from '../../types';
import { Card } from '../../types/Card';
import { CollectionEntry, Currency } from '../../types/Collection';
import VirtualizedCardGrid from '../card/VirtualizedCardGrid';
import { CollectionBinderView, type BinderLayout } from './CollectionBinderView';
import { CollectionBySetView } from './CollectionBySetView';
import { CollectionChecklistView } from './CollectionChecklistView';
import { CollectionListView } from './CollectionListView';
import type { CollectionViewMode } from './CollectionViewOptions';

interface CollectionCardsProps {
  readonly view: CollectionView;
  readonly viewMode: CollectionViewMode;
  readonly entries: CollectionEntry[];
  /** Before the filters: the checklist of a set ticks what is owned, shown or not. */
  readonly allEntries: CollectionEntry[];
  readonly matchesCard: (card: Card) => boolean;
  readonly setCode: string;
  readonly cardSize: CardSize;
  readonly currency: Currency;
  readonly binderLayout: BinderLayout;
  readonly scrollRef: RefObject<HTMLElement | null>;
  readonly onSelectCard: (card: Card) => void;
}

/** The collection's cards in the chosen view. */
export function CollectionCards({
  view,
  viewMode,
  entries,
  allEntries,
  matchesCard,
  setCode,
  cardSize,
  currency,
  binderLayout,
  scrollRef,
  onSelectCard
}: CollectionCardsProps) {
  const { t } = useTranslation();
  const usesOf = useDeckUses();
  const wantedFor = useCallback(
    (card: Card) => {
      const names = usesOf(card).map(({ deck }) => deck.name);
      return names.length > 0 ? t('collection.wantedFor', { decks: names.join(', ') }) : t('collection.wantedNoDeck');
    },
    [usesOf, t]
  );
  const cards = useMemo(() => entries.map((entry) => entry.card), [entries]);
  const englishPrices = useMemo(
    () => new Map(entries.map((entry) => [entry.id, entry.fallbackPrices ?? null] as const)),
    [entries]
  );

  switch (viewMode) {
    case 'grid':
      return (
        <VirtualizedCardGrid
          cards={cards}
          size={cardSize}
          scrollRef={scrollRef}
          showCollectionControls
          englishPrices={englishPrices}
          noteOf={view === 'wishlist' ? wantedFor : undefined}
        />
      );
    case 'list':
      return (
        <CollectionListView entries={entries} currency={currency} onSelectCard={onSelectCard} scrollRef={scrollRef} />
      );
    case 'checklist':
      return (
        <CollectionChecklistView
          entries={entries}
          allEntries={allEntries}
          matchesCard={matchesCard}
          setCode={setCode}
          onSelectCard={onSelectCard}
          scrollRef={scrollRef}
        />
      );
    case 'bySet':
      return <CollectionBySetView entries={entries} onSelectCard={onSelectCard} />;
    case 'binder':
      return <CollectionBinderView entries={entries} onSelectCard={onSelectCard} layout={binderLayout} />;
  }
}

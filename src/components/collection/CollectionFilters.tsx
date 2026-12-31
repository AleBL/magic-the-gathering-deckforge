import { ReactNode, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SearchIcon } from '../icons';
import { useCollectionFilters } from '../../hooks/useCollectionFilters';
import { CardSize } from '../../types';
import { CollectionEntry } from '../../types/Collection';
import CardFilterBar from '../card/CardFilterBar';
import CardSizeSelector from '../card/CardSizeSelector';
import SearchFiltersPanel from '../card/SearchFilters';

interface CollectionFiltersProps {
  readonly search: ReturnType<typeof useCollectionFilters>;
  /** The view's entries, whose sets fill the set list. */
  readonly entries: CollectionEntry[];
  readonly cardSize: CardSize;
  /** Left out where no card is drawn at a chosen size. */
  readonly onCardSizeChange?: (size: CardSize) => void;
  /** The end of the row. */
  readonly children: ReactNode;
}

/**
 * One row: the filters, the name, the set, the card size and what the collection puts after them.
 * The colour and type quick filters live in the filters panel (and in the phone's sheet), not on a
 * row of their own. The filters come first so the panel opens from the left edge. Rarity lives in
 * the advanced panel only: a second rarity select on this row set the same filter.
 */
export function CollectionFilters({ search, entries, cardSize, onCardSizeChange, children }: CollectionFiltersProps) {
  const { t } = useTranslation();
  const { filters, setFilters } = search;

  const availableSets = useMemo(() => {
    const seen = new Map<string, string>();
    for (const entry of entries) {
      if (entry.set) seen.set(entry.set, entry.card.set_name || entry.set.toUpperCase());
    }
    return Array.from(seen, ([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [entries]);

  return (
    <div className="@container flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
      <label className="relative block sm:order-2 sm:flex-1 sm:min-w-[11rem] sm:max-w-[22rem]">
        <span className="sr-only">{t('collection.searchLabel')}</span>
        <SearchIcon
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search.name}
          onChange={(event) => search.setName(event.target.value)}
          placeholder={t('collection.searchPlaceholder')}
          className="w-full pl-11 pr-4 py-2.5 bg-surface-1 border border-line-strong rounded-lg text-base text-fg placeholder:text-fg-muted focus:outline-none focus:border-fg-muted focus-visible:outline-2 focus-visible:outline-focus transition-colors duration-150"
        />
      </label>
      <SearchFiltersPanel
        filters={filters}
        setFilters={setFilters}
        hideOracleTag
        extraFilters={
          <div className="max-sm:hidden">
            <h3 className="rule-heading font-display mb-3">{t('collection.colorsTypes')}</h3>
            <CardFilterBar filters={filters} setFilters={setFilters} mobileLayout />
          </div>
        }
        mobileExtras={
          <div className="space-y-3">
            <CardFilterBar filters={filters} setFilters={setFilters} mobileLayout />
            {onCardSizeChange ? (
              <div className="pt-2 border-t border-line">
                <span className="form-label">{t('search.cardSize')}</span>
                <CardSizeSelector selectedSize={cardSize} onSizeChange={onCardSizeChange} />
              </div>
            ) : null}
          </div>
        }
      />
      <label className="sm:order-3 flex items-center justify-between sm:justify-start gap-2 text-sm font-medium text-fg-secondary">
        {t('collection.set')}
        <select
          data-pick="edition"
          value={search.setCode}
          onChange={(event) => search.setSetCode(event.target.value)}
          className="flex-1 sm:flex-none max-w-[60%] sm:max-w-[190px]"
        >
          <option value="">{t('search.all')}</option>
          {availableSets.map((set) => (
            <option key={set.code} value={set.code}>
              {set.name}
            </option>
          ))}
        </select>
      </label>
      {onCardSizeChange ? (
        <div className="hidden sm:order-4 sm:block">
          <CardSizeSelector hasLabel selectedSize={cardSize} onSizeChange={onCardSizeChange} />
        </div>
      ) : null}
      <div className="sm:order-5 sm:ml-auto">{children}</div>
    </div>
  );
}

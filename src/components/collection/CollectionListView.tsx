import { englishCardName, localizedCardName } from '../../utils/cardFaces';
import { useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuArrowDown, LuArrowUp, LuArrowUpDown, LuMinus, LuPlus } from 'react-icons/lu';
import { useWindowedRows } from '../../hooks/useWindowedRows';
import { decrementOwned, incrementOwned } from '../../services/collectionService';
import { CollectionEntry, Currency } from '../../types/Collection';
import { Card } from '../../types/Card';
import { formatCurrency } from '../../utils/collectionMath';
import { artView, cardArtCrop } from '../../utils/deckCover';

interface CollectionListViewProps {
  entries: CollectionEntry[];
  currency: Currency;
  onSelectCard: (card: Card) => void;
  scrollRef: RefObject<HTMLElement | null>;
}

type SortKey = 'name' | 'set' | 'rarity' | 'quantity' | 'price';

/** Rarity has a meaningful order that alphabetical sorting would scramble. */
const RARITY_RANK: Record<string, number> = { common: 0, uncommon: 1, rare: 2, mythic: 3, special: 4, bonus: 5 };

/** Rarity is stored as the Scryfall slug; the UI must not show the slug. */
const RARITY_KEYS: Record<string, string> = {
  common: 'search.common',
  uncommon: 'search.uncommon',
  rare: 'search.rare',
  mythic: 'search.mythic',
  special: 'search.special',
  bonus: 'search.bonus'
};

/** A copy's price: its own, else its English printing's; 0 when neither is known. */
const unitPrice = (entry: CollectionEntry, currency: Currency): number => {
  const own = currency === 'eur' ? entry.card.prices?.eur : entry.card.prices?.usd;
  const english = currency === 'eur' ? entry.fallbackPrices?.eur : entry.fallbackPrices?.usd;
  const raw = own || english;
  return raw ? parseFloat(raw) : 0;
};

/**
 * One row per printing, with the columns a collection is actually queried by. A grid shows
 * about eight cards per screen; this shows forty, and it can answer "what is my most valuable
 * card" or "where are my duplicates" — questions the card grid cannot.
 */
export function CollectionListView({ entries, currency, onSelectCard, scrollRef }: CollectionListViewProps) {
  const { t } = useTranslation();
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: 'name', asc: true });

  const sorted = useMemo(() => {
    const direction = sort.asc ? 1 : -1;
    return [...entries].sort((a, b) => {
      switch (sort.key) {
        case 'set':
          return direction * (a.set || '').localeCompare(b.set || '');
        case 'rarity':
          return direction * ((RARITY_RANK[a.rarity] ?? -1) - (RARITY_RANK[b.rarity] ?? -1));
        case 'quantity':
          return direction * (a.quantity - b.quantity);
        case 'price':
          return direction * (unitPrice(a, currency) - unitPrice(b, currency));
        default:
          return direction * a.name.localeCompare(b.name);
      }
    });
  }, [entries, sort, currency]);

  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const rows = useWindowedRows({ count: sorted.length, scrollRef, listRef: bodyRef, estimate: 49 });
  const spacer = (height: number) =>
    height > 0 ? (
      <tr aria-hidden="true">
        <td style={{ height, padding: 0 }} />
      </tr>
    ) : null;

  const toggle = (key: SortKey) => setSort((current) => ({ key, asc: current.key === key ? !current.asc : true }));

  const header = (key: SortKey, label: ReactNode, className = '') => (
    // `aria-sort` belongs on the header cell, not on the control inside it.
    <th
      scope="col"
      aria-sort={sort.key === key ? (sort.asc ? 'ascending' : 'descending') : 'none'}
      className={`px-3 py-2 ${className}`}
    >
      <button
        type="button"
        onClick={() => toggle(key)}
        className="inline-flex min-h-8 items-center gap-1.5 font-semibold text-xs text-fg-muted hover:text-accent transition-colors"
      >
        {label}
        {sort.key !== key ? (
          <LuArrowUpDown className="text-xs opacity-40" />
        ) : sort.asc ? (
          <LuArrowUp className="text-xs" />
        ) : (
          <LuArrowDown className="text-xs" />
        )}
      </button>
    </th>
  );

  return (
    // Wide on purpose: the table scrolls inside itself rather than pushing the page sideways.
    <div className="overflow-x-auto rounded-xl border border-line">
      {/* Fixed columns: sized by the rows on screen, they would shift while the list scrolls. */}
      <table className="w-full min-w-[320px] table-fixed text-sm" aria-rowcount={sorted.length + 1}>
        <thead className="bg-surface-2 border-b border-line">
          <tr>
            {header('name', t('collection.cardName'), 'text-left')}
            {header('set', t('collection.set'), 'text-left hidden sm:table-cell sm:w-21 lg:w-62')}
            {/* Two printings of one card in one set differ by number and language: without them
                two "Lightning Bolt · Secret Lair" rows could not be told apart. */}
            <th
              scope="col"
              className="px-3 py-2 text-left text-xs font-semibold text-fg-muted hidden sm:table-cell w-14 lg:w-18"
            >
              {t('collection.collectorNumber')}
            </th>
            <th
              scope="col"
              className="px-3 py-2 text-left text-xs font-semibold text-fg-muted hidden md:table-cell w-17 lg:w-20"
            >
              {t('collection.language')}
            </th>
            {header('rarity', t('search.rarity'), 'text-left hidden md:table-cell w-24 lg:w-28')}
            {/* One column, label spelled out only where it fits — two <th> would leave the
                body cells misaligned against the header. */}
            {header(
              'quantity',
              <>
                <span className="hidden md:inline">{t('collection.quantity')}</span>
                <span className="md:hidden">{t('collection.quantityShort')}</span>
              </>,
              'text-right w-25 md:w-30 lg:w-36'
            )}
            {header('price', t('collection.value'), 'text-right hidden sm:table-cell w-24 lg:w-28')}
          </tr>
        </thead>
        <tbody ref={bodyRef}>
          {spacer(rows.before)}
          {sorted.slice(rows.start, rows.end).map((entry, offset) => (
            <tr
              key={entry.id}
              {...rows.rowProps(rows.start + offset)}
              aria-rowindex={rows.start + offset + 2}
              onClick={() => onSelectCard(entry.card)}
              className="border-b border-line last:border-0 hover:bg-surface-2 cursor-pointer transition-colors"
            >
              <td className="px-3 py-1.5">
                <span className="flex items-center gap-3">
                  <span className="collection-thumb" aria-hidden="true">
                    {cardArtCrop(entry.card) ? (
                      <img src={cardArtCrop(entry.card)} alt="" loading="lazy" style={artView(entry.card)} />
                    ) : null}
                  </span>
                  <button type="button" className="text-left font-semibold text-fg hover:text-accent">
                    {localizedCardName(entry.card)}
                    {englishCardName(entry.card) ? (
                      <small className="english-name" lang="en">
                        {englishCardName(entry.card)}
                      </small>
                    ) : null}
                  </button>
                </span>
              </td>
              {/* Set name in full where there is room; the code is the fallback and the
                  narrow-screen form, since "DOM" is recognisable but not readable. */}
              <td className="px-3 py-2 text-fg-muted text-xs hidden sm:table-cell max-w-[14rem]">
                <span className="hidden lg:block truncate" title={entry.card.set_name}>
                  {entry.card.set_name || entry.set?.toUpperCase()}
                </span>
                <span className="lg:hidden uppercase">{entry.set}</span>
              </td>
              <td className="px-3 py-2 text-fg-muted text-xs tabular-nums hidden sm:table-cell">
                {entry.card.collector_number ? `#${entry.card.collector_number}` : ''}
              </td>
              <td className="px-3 py-2 text-fg-muted text-xs hidden md:table-cell">
                {(entry.card.lang ?? 'en').toUpperCase()}
              </td>
              <td className="px-3 py-2 text-fg-muted text-xs hidden md:table-cell">
                {RARITY_KEYS[entry.rarity] ? t(RARITY_KEYS[entry.rarity]) : entry.rarity}
              </td>
              {/* The count is changed in place: opening the card to add a copy was a detour. */}
              <td className="px-2 py-1.5 text-right">
                <span className="collection-list-stepper">
                  <button
                    type="button"
                    aria-label={`${t('collection.decrement')}: ${localizedCardName(entry.card)}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      void decrementOwned(entry.card);
                    }}
                  >
                    <LuMinus aria-hidden="true" />
                  </button>
                  <span className="min-w-[2ch] text-center font-semibold tabular-nums text-fg">{entry.quantity}</span>
                  <button
                    type="button"
                    aria-label={`${t('collection.increment')}: ${localizedCardName(entry.card)}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      void incrementOwned(entry.card);
                    }}
                  >
                    <LuPlus aria-hidden="true" />
                  </button>
                </span>
              </td>
              <td className="px-3 py-2 text-right tabular-nums text-fg-muted hidden sm:table-cell">
                {unitPrice(entry, currency) > 0
                  ? formatCurrency(unitPrice(entry, currency) * entry.quantity, currency)
                  : t('search.noPriceShort')}
              </td>
            </tr>
          ))}
          {spacer(rows.after)}
        </tbody>
      </table>
    </div>
  );
}

import { useTranslation } from 'react-i18next';
import { LuInfo } from 'react-icons/lu';
import { Currency } from '../../types/Collection';
import { CollectionSummary, formatCurrency } from '../../utils/collectionMath';
import { CollectionView } from '../../hooks/useCollection';

interface CollectionSummaryBarProps {
  summary: CollectionSummary;
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
  /** Which tab is open — the value stat reports on that tab, not on the whole database. */
  view: CollectionView;
}

/**
 * Totals line for the tab in view. Every figure describes the list on screen: the owned tab
 * counts copies and printings, the wishlist counts wanted cards. Showing the owned totals while
 * the wishlist is open — and repeating the wishlist as a fourth figure — made the line read as a
 * mismatched set of numbers. A line of text rather than a row of boxes: the figures in the
 * book's gilt numerals, a gilt point between them (components.css).
 */
export function CollectionSummaryBar({ summary, currency, onCurrencyChange, view }: CollectionSummaryBarProps) {
  const { t } = useTranslation();

  // Owned value multiplies by copies; the wishlist counts each wanted printing once. The
  // label names which is on screen, since the two figures are easily mistaken.
  const isWishlist = view === 'wishlist';
  const value = isWishlist ? summary.wishlistValue : summary.totalValue;
  const valueLabel = isWishlist ? t('collection.wishlistValue') : t('collection.ownedValue');

  const stat = (label: string, value: string) => (
    <div className="collection-stat flex items-baseline gap-1.5">
      <span className="font-decor text-[22px] leading-none text-gilt">{value}</span>
      <span className="text-[15px] text-fg-secondary">{label}</span>
    </div>
  );

  return (
    <div className="flex flex-col gap-1.5">
      {/* Wraps on a phone, where the points between the figures are dropped. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:gap-x-2.5">
        {isWishlist ? (
          // On the wishlist a "unique printings" chip would just repeat the count: each wanted
          // card is one printing, and quantity has no meaning there.
          stat(t('collection.wishlistCards', { count: summary.wishlistCount }), String(summary.wishlistCount))
        ) : (
          <>
            {stat(t('collection.totalCards'), String(summary.totalCopies))}
            {stat(t('collection.uniquePrintings', { count: summary.uniquePrintings }), String(summary.uniquePrintings))}
          </>
        )}
        {stat(valueLabel, formatCurrency(value, currency))}

        <div className="w-fit flex items-center rounded-full bg-surface-1 border border-line p-0.5 shadow-sm sm:ml-2">
          {(['usd', 'eur'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onCurrencyChange(code)}
              aria-pressed={currency === code}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                currency === code ? 'bg-select-soft text-fg ring-1 ring-select' : 'text-fg-muted hover:text-fg '
              }`}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Scryfall has no prices for non-English printings; when we borrowed the
          English printing's price as an estimate, say so. */}
      {summary.fallbackPricedCount > 0 ? (
        <p className="flex items-center gap-1.5 text-xs text-fg-muted">
          <LuInfo className="text-accent shrink-0" />
          {t('collection.priceFallbackNote', { count: summary.fallbackPricedCount })}
        </p>
      ) : null}
    </div>
  );
}

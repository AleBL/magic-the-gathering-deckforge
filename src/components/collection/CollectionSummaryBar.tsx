import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InfoIcon } from '../icons';
import { Currency } from '../../types/Collection';
import { lastCardRefresh } from '../../services/savedCardRefresh';
import { CollectionSummary, formatCurrency } from '../../utils/collectionMath';
import { formatDay } from '../../utils/numberFormat';
import { CollectionView } from '../../hooks/useCollection';
import { SegmentedControl } from '../ui/SegmentedControl';

interface CollectionSummaryBarProps {
  summary: CollectionSummary;
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
  /** Which tab is open — the value stat reports on that tab, not on the whole database. */
  view: CollectionView;
  /** Heads the highlights, where the phone keeps the currency with the filters. */
  isInHighlights?: boolean;
}

interface CurrencyChoiceProps {
  readonly currency: Currency;
  readonly onChange: (currency: Currency) => void;
  readonly className?: string;
}

export function CurrencyChoice({ currency, onChange, className = '' }: CurrencyChoiceProps) {
  const { t } = useTranslation();
  return (
    <SegmentedControl
      ariaLabel={t('collection.currency')}
      value={currency}
      onChange={onChange}
      options={[
        { value: 'usd', label: 'USD' },
        { value: 'eur', label: 'EUR' }
      ]}
      className={`w-fit ${className}`}
      optionClassName="px-3 font-semibold"
    />
  );
}

/**
 * Totals line for the tab in view. Every figure describes the list on screen: the owned tab
 * counts copies and printings, the wishlist counts wanted cards. Showing the owned totals while
 * the wishlist is open — and repeating the wishlist as a fourth figure — made the line read as a
 * mismatched set of numbers. A line of text rather than a row of boxes: the figures in the
 * book's gilt numerals, a gilt point between them (components.css).
 */
export function CollectionSummaryBar({
  summary,
  currency,
  onCurrencyChange,
  view,
  isInHighlights = false
}: CollectionSummaryBarProps) {
  const { t } = useTranslation();
  const [isNoteOpen, setIsNoteOpen] = useState(false);

  // Owned value multiplies by copies; the wishlist counts each wanted printing once. The
  // label names which is on screen, since the two figures are easily mistaken.
  const isWishlist = view === 'wishlist';
  const value = isWishlist ? summary.wishlistValue : summary.totalValue;
  const valueLabel = isWishlist ? t('collection.wishlistValue') : t('collection.ownedValue');

  const refreshed = lastCardRefresh();
  const pricesFrom = refreshed ? t('collection.pricesFrom', { date: formatDay(refreshed) }) : undefined;

  const stat = (label: string, value: string) => (
    <div className="collection-stat flex items-baseline gap-1 lg:gap-1.5">
      <span className="font-decor text-[length:calc(1.375rem*var(--text-k))] leading-none text-gilt">{value}</span>
      <span className={label === valueLabel ? 'sr-only' : 'text-[length:calc(1rem*var(--text-k))] text-fg-secondary'}>
        {label}
      </span>
    </div>
  );

  return (
    <div className="relative">
      {/* Wraps on a phone, where the points between the figures are dropped. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:gap-x-1.5 lg:gap-x-2.5">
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
        <div className="flex items-center gap-1" title={pricesFrom}>
          {stat(valueLabel, `${summary.fallbackPricedCount > 0 ? '~' : ''}${formatCurrency(value, currency)}`)}
          {summary.fallbackPricedCount > 0 ? (
            <button
              type="button"
              aria-expanded={isNoteOpen}
              aria-label={t('collection.priceNoteLabel')}
              onClick={() => setIsNoteOpen((open) => !open)}
              className="touch-hitarea relative flex h-7 w-7 items-center justify-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg"
            >
              <InfoIcon aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <CurrencyChoice
          currency={currency}
          onChange={onCurrencyChange}
          className={isInHighlights ? 'max-lg:hidden ml-auto' : 'lg:ml-2'}
        />
      </div>

      {summary.fallbackPricedCount > 0 && isNoteOpen ? (
        <p className="absolute right-0 top-full z-20 mt-2 flex w-80 max-w-[calc(100vw-2rem)] items-start gap-1.5 rounded-lg border border-line-strong bg-surface-1 p-3 text-sm text-fg-secondary shadow-lg">
          <InfoIcon className="mt-1 text-gilt shrink-0" />
          {t('collection.priceFallbackNote', { count: summary.fallbackPricedCount })} {pricesFrom}
        </p>
      ) : null}
    </div>
  );
}

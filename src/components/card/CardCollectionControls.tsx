import { useTranslation } from 'react-i18next';
import { LuHeart, LuMinus, LuPlus } from 'react-icons/lu';
import { Card } from '../../types/Card';
import { useCardCollection } from '../../hooks/useCardCollection';

interface CardCollectionControlsProps {
  card: Card;
  /**
   * `overlay` — compact cluster for the card grid (appears on hover, stays
   * visible while owned/wishlisted). `panel` — labelled row for the detail modal.
   */
  variant?: 'overlay' | 'panel';
  /**
   * Small card sizes: the overlay covers most of the art, so it fades in on hover/focus
   * instead of sitting on top permanently. It stays put whenever the card is already owned or
   * wishlisted, since then the badge is the information, not a control.
   */
  revealOnHover?: boolean;
  /**
   * Overlay only: show how many copies are owned, with no controls. The deck editor uses it, where
   * a "– N +" on a result reads as the quantity in the deck while it changes the collection.
   */
  readOnly?: boolean;
}

export function CardCollectionControls({
  card,
  variant = 'overlay',
  revealOnHover,
  readOnly = false
}: CardCollectionControlsProps) {
  const { t } = useTranslation();
  const { quantity, totalOwned, wishlist, increment, decrement, toggleWishlist } = useCardCollection(card);

  // The search filter matches by card, the badge counts a printing — so a result could read
  // "0" while the filter had just kept it as owned. Naming the other copies reconciles the
  // two without changing what either one means.
  const ownsOtherPrintings = totalOwned > quantity;

  const stop = (e: React.MouseEvent) => e.stopPropagation();

  if (variant === 'panel') {
    return (
      <div className="flex items-center justify-between gap-3 w-full mt-3 p-3 rounded-xl bg-surface-2 border border-line">
        <span className="text-sm font-semibold text-fg-secondary">
          {t('collection.inCollection')}
          {ownsOtherPrintings ? (
            <span className="block text-[11px] font-medium text-fg-muted">
              {t('collection.ownsOtherPrinting', { count: totalOwned })}
            </span>
          ) : null}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleWishlist}
            aria-pressed={wishlist}
            title={t('collection.wishlist')}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
              wishlist
                ? 'bg-danger-soft text-danger '
                : 'bg-surface-1 text-fg-muted hover:text-danger border border-line-strong '
            }`}
          >
            {wishlist ? <LuHeart fill="currentColor" className="text-sm" /> : <LuHeart className="text-sm" />}
          </button>
          <div className="flex items-center gap-2 rounded-full bg-surface-1 border border-line-strong px-1.5 py-1">
            <button
              type="button"
              onClick={decrement}
              disabled={quantity === 0}
              aria-label={t('collection.decrement')}
              className="w-8 h-8 rounded-full flex items-center justify-center text-fg-secondary hover:bg-gray-100 dark:hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <LuMinus className="text-[11px]" />
            </button>
            <span className="min-w-[2ch] text-center text-sm font-semibold text-fg tabular-nums">{quantity}</span>
            <button
              type="button"
              onClick={increment}
              aria-label={t('collection.increment')}
              className="w-8 h-8 rounded-full flex items-center justify-center border border-accent bg-surface-1 text-accent hover:bg-accent-soft transition-colors"
            >
              <LuPlus className="text-[11px]" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (readOnly) {
    if (totalOwned === 0) return null;
    return (
      <span className="absolute bottom-2 left-2 z-30 pointer-events-none rounded-full bg-black/70 border border-white/20 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums shadow-md">
        {t('collection.ownedCount', { count: totalOwned })}
      </span>
    );
  }

  return (
    // sm+: always visible on large cards, and on small and medium ones once the card is owned
    // or wishlisted. An unowned small card shows them on hover or keyboard focus, where a
    // permanent strip would cover most of its art. Bottom strip: the name runs along the top.
    <div
      className={`absolute bottom-2 left-2 z-30 flex flex-col items-start gap-1.5 ${
        revealOnHover && quantity === 0 && !wishlist
          ? 'opacity-0 focus-within:opacity-100 group-hover:opacity-100 transition-opacity duration-200'
          : ''
      }`}
    >
      {/* Below sm the editing cluster stays hidden — on phones the grid is dense and mis-taps
          were constant, so editing lives in the detail panel — but the count itself is the
          point of the collection tab, so it shows read-only. */}
      {totalOwned > 0 ? (
        <span className="sm:hidden pointer-events-none rounded-full bg-black/70 border border-white/20 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums shadow-md">
          {quantity > 0 ? `${quantity}x` : t('collection.ownsOtherPrinting', { count: totalOwned })}
        </span>
      ) : null}

      <div className="hidden sm:flex flex-col items-start gap-1.5">
        {quantity > 0 ? (
          <div className="flex items-center gap-1 bg-black/65 rounded-full shadow-md border border-white/20 p-1 pointer-events-auto">
            <button
              type="button"
              onClick={(e) => {
                stop(e);
                decrement();
              }}
              title={t('collection.decrement')}
              aria-label={t('collection.decrement')}
              className="w-7 h-7 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors"
            >
              <LuMinus className="text-[11px]" />
            </button>
            <span className="min-w-[2ch] text-center text-xs font-semibold text-white tabular-nums">{quantity}</span>
            <button
              type="button"
              onClick={(e) => {
                stop(e);
                increment();
              }}
              title={t('collection.increment')}
              aria-label={t('collection.increment')}
              className="w-7 h-7 sm:w-6 sm:h-6 rounded-full flex items-center justify-center border border-accent bg-surface-1 text-accent hover:bg-accent-soft transition-colors"
            >
              <LuPlus className="text-[11px]" />
            </button>
          </div>
        ) : (
          // Labeled chip ("+ Collection") instead of a bare plus icon — the
          // action reads instantly on both desktop and mobile.
          <button
            type="button"
            onClick={(e) => {
              stop(e);
              increment();
            }}
            title={t('collection.markOwned')}
            aria-label={t('collection.markOwned')}
            className="flex items-center gap-1.5 h-8 sm:h-7 pl-2.5 pr-3 rounded-full bg-black/65 text-white text-[11px] font-semibold shadow-md border border-white/20 hover:bg-primary hover:text-on-primary transition-colors pointer-events-auto"
          >
            <LuPlus className="text-[11px] shrink-0" />
            {t('collection.tab')}
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            stop(e);
            toggleWishlist();
          }}
          aria-pressed={wishlist}
          title={t('collection.wishlist')}
          aria-label={t('collection.wishlist')}
          className={`w-8 h-8 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shadow-md border transition-colors pointer-events-auto ${
            wishlist
              ? 'bg-danger text-on-danger border-danger'
              : 'bg-black/65 text-white/90 border-white/20 hover:bg-danger hover:text-on-danger'
          }`}
        >
          {wishlist ? <LuHeart fill="currentColor" className="text-xs" /> : <LuHeart className="text-xs" />}
        </button>
      </div>
    </div>
  );
}

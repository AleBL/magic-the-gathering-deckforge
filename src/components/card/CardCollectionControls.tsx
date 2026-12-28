import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuMinus, LuPlus } from 'react-icons/lu';
import { RibbonIcon, RibbonOutlineIcon, ShelfIcon } from '../icons';
import { Card } from '../../types/Card';
import { useCardCollection } from '../../hooks/useCardCollection';

interface CardCollectionControlsProps {
  card: Card;
  /**
   * `bar` — the row under a card in the collection's grid, off the art: "+ Owned" (or the owned
   * copies with − and +) and the wishlist toggle. From sm up; on phones the grid is dense and
   * mis-taps were constant, so editing lives in the detail panel there.
   * `overlay` — the owned count over the art: on phones only, or at every size with `readOnly`.
   * `panel` — the detail modal's two ruled rows, owned copies and the wishlist.
   * `wishlist` — the bookmark alone, beside a search result's Add.
   */
  variant?: 'bar' | 'overlay' | 'panel' | 'wishlist';
  /**
   * Overlay only: show how many copies are owned, with no controls. Search results use it, where
   * a "– N +" reads as the quantity in the deck while it changes the collection.
   */
  readOnly?: boolean;
}

export function CardCollectionControls({ card, variant = 'overlay', readOnly = false }: CardCollectionControlsProps) {
  const { t } = useTranslation();
  const { acquire, quantity, totalOwned, wishlist, increment, decrement, toggleWishlist } = useCardCollection(card);
  const wishlistLabelId = useId();
  const wishlistStateId = useId();

  // The search filter matches by card, the badge counts a printing — so a result could read
  // "0" while the filter had just kept it as owned. Naming the other copies reconciles the
  // two without changing what either one means.
  const ownsOtherPrintings = totalOwned > quantity;
  const otherPrintingsNote = t('collection.ownsOtherPrinting', { count: totalOwned });

  // The wishlist is a bookmark, not a heart: a heart read as "like", and a marked page belongs
  // to the book. Marked, it takes the selection's sea green.
  const wishlistIcon = wishlist ? (
    <RibbonIcon className="text-select" fill="currentColor" />
  ) : (
    <RibbonOutlineIcon className="text-gilt" />
  );

  if (variant === 'wishlist') {
    return (
      <button
        type="button"
        onClick={toggleWishlist}
        aria-pressed={wishlist}
        title={t('collection.wishlist')}
        aria-label={t('collection.wishlist')}
        className="card-wish"
      >
        {wishlistIcon}
      </button>
    );
  }

  if (variant === 'bar') {
    return (
      // A container, so a narrow card keeps the icons and drops the words. The wishlist sits
      // beside the owned control, not pushed to the far edge of a wide card. "Owned" beside the
      // stepper needs about 14rem with the wishlist's word: below that (the M size) it clipped
      // the stepper's "+", so it shows from G up, as the small size never showed it.
      <div className="@container hidden sm:flex items-center gap-1.5 mt-1.5 min-w-0">
        {quantity > 0 ? (
          <div className="flex items-center gap-0.5 h-8 pl-1 @[11rem]:pl-2.5 pr-[3px] rounded-lg border border-line-strong bg-surface-1">
            <span className="hidden @[14.5rem]:inline mr-1 text-sm font-medium text-fg-secondary">
              {t('collection.owned')}
            </span>
            <button
              type="button"
              onClick={decrement}
              title={t('collection.decrement')}
              aria-label={t('collection.decrement')}
              className="w-[26px] h-[26px] rounded-md flex items-center justify-center text-fg-secondary hover:bg-surface-2 transition-colors"
            >
              <LuMinus className="text-xs" />
            </button>
            <span className="min-w-[2ch] text-center font-display text-[length:calc(16px*var(--text-k,1))] leading-none text-gilt">
              {quantity}
            </span>
            <button
              type="button"
              onClick={increment}
              title={t('collection.increment')}
              aria-label={t('collection.increment')}
              className="w-[26px] h-[26px] rounded-md flex items-center justify-center text-fg-secondary hover:bg-surface-2 transition-colors"
            >
              <LuPlus className="text-xs" />
            </button>
          </div>
        ) : wishlist ? (
          <button type="button" onClick={acquire} className="secondary-button h-8 gap-1 px-2.5 py-0 text-sm">
            <LuCheck className="shrink-0 text-xs" aria-hidden="true" />
            {t('collection.gotIt')}
          </button>
        ) : (
          <button
            type="button"
            onClick={increment}
            title={ownsOtherPrintings ? otherPrintingsNote : t('collection.markOwned')}
            aria-label={t('collection.markOwned')}
            className="h-8 px-2.5 rounded-lg border border-line-strong bg-surface-1 flex items-center gap-1 text-sm font-medium text-fg hover:border-primary transition-colors"
          >
            <LuPlus className="text-xs text-primary shrink-0" aria-hidden="true" />
            <span className="hidden @[8rem]:inline">{t('collection.owned')}</span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleWishlist}
          aria-pressed={wishlist}
          title={t('collection.wishlist')}
          aria-label={t('collection.wishlist')}
          className={`h-8 px-2 rounded-lg border flex items-center gap-1 text-sm font-medium transition-colors ${
            wishlist
              ? 'bg-select-soft border-select text-fg'
              : 'border-transparent text-fg-secondary hover:bg-surface-2'
          }`}
        >
          {wishlistIcon}
          <span className="hidden @[11rem]:inline">{t('collection.wishShort')}</span>
        </button>
      </div>
    );
  }

  if (variant === 'panel') {
    return (
      <div className="w-full mt-3 border-y border-line-strong divide-y divide-dotted divide-line-strong">
        <div className="flex items-center justify-between gap-3 px-0.5 py-2">
          <span className="text-sm font-medium text-fg">
            {t('collection.owned')}
            {ownsOtherPrintings ? <span className="block text-xs text-fg-muted">{otherPrintingsNote}</span> : null}
          </span>
          <div className="flex items-center gap-1 p-[3px] rounded-[10px] border border-line-strong bg-surface-1">
            <button
              type="button"
              onClick={decrement}
              disabled={quantity === 0}
              aria-label={t('collection.decrement')}
              className="w-11 h-11 sm:w-[34px] sm:h-[34px] rounded-md flex items-center justify-center text-fg-secondary hover:bg-surface-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <LuMinus className="text-xs" />
            </button>
            <span className="min-w-[2.2ch] text-center font-display text-lg leading-none text-gilt">{quantity}</span>
            <button
              type="button"
              onClick={increment}
              aria-label={t('collection.increment')}
              className="w-11 h-11 sm:w-[34px] sm:h-[34px] rounded-md flex items-center justify-center text-fg-secondary hover:bg-surface-2 transition-colors"
            >
              <LuPlus className="text-xs" />
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 px-0.5 py-2">
          <span id={wishlistLabelId} className="text-sm font-medium text-fg">
            {t('collection.wishlist')}
          </span>
          <button
            type="button"
            onClick={toggleWishlist}
            aria-pressed={wishlist}
            aria-labelledby={`${wishlistLabelId} ${wishlistStateId}`}
            className={`h-11 sm:h-10 px-3.5 rounded-lg border flex items-center gap-1.5 text-sm font-medium text-fg transition-colors ${
              wishlist ? 'bg-select-soft border-select' : 'bg-surface-1 border-line-strong hover:bg-surface-2'
            }`}
          >
            {wishlistIcon}
            <span id={wishlistStateId}>{wishlist ? t('collection.onWishlist') : t('collection.addToWishlist')}</span>
          </button>
        </div>
      </div>
    );
  }

  // Phones: the count is the point of the collection tab, so it shows over the art, read-only.
  // From sm up the bar under the card says it; a search result (`readOnly`) has no bar, so there
  // the seal stays at every size. One seal everywhere: the collection's icon and the count, an
  // asterisk for copies of other printings. The sentence ("3 in all, across printings") ran across
  // the rules text, and stays as the seal's accessible name.
  if (totalOwned === 0) return null;
  return (
    <span
      className={readOnly ? 'owned-seal' : 'owned-seal sm:hidden'}
      role="img"
      aria-label={quantity > 0 ? t('collection.ownedCount', { count: quantity }) : otherPrintingsNote}
    >
      <ShelfIcon aria-hidden="true" />
      {quantity > 0 ? quantity : totalOwned}
      {quantity > 0 ? null : <span aria-hidden="true">*</span>}
    </span>
  );
}

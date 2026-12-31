import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPlus } from 'react-icons/lu';
import { RibbonIcon, ShelfIcon } from '../icons';
import { CollectionView } from '../../hooks/useCollection';
import { useSlidingMark } from '../../hooks/useSlidingMark';

interface CollectionHeaderProps {
  readonly view: CollectionView;
  readonly onViewChange: (view: CollectionView) => void;
  readonly ownedCount: number;
  readonly wishlistCount: number;
  /** Nothing owned yet: the page itself offers the ways to start. */
  readonly isFirstVisit: boolean;
  readonly isLoading: boolean;
  readonly onAddCards: () => void;
  /** The buttons after "Add cards". */
  readonly children: ReactNode;
}

/**
 * One row from lg. md: the title and the actions, the tabs under them across the width (at 820 one
 * row ran past the edge, "Ocultar filtros" off screen). Phones: stacked.
 */
export function CollectionHeader({
  view,
  onViewChange,
  ownedCount,
  wishlistCount,
  isFirstVisit,
  isLoading,
  onAddCards,
  children
}: CollectionHeaderProps) {
  const { t } = useTranslation();
  const tabs = useSlidingMark('[aria-pressed="true"]', view);

  // The two views are dividers standing on the header's rule, like the deck's zones, the count
  // in gilt on the open one.
  const viewTab = (value: CollectionView, icon: ReactNode, label: string, count: number) => (
    <button
      type="button"
      onClick={() => onViewChange(value)}
      aria-pressed={view === value}
      className={`zone-divider collection-view-tab ${view === value ? 'zone-divider-active' : ''}`}
    >
      {icon}
      {label}
      <span className="zone-divider-count">{count}</span>
    </button>
  );

  return (
    <div className="panel-header panel-header-tabs relative z-10 flex-col items-start gap-3 md:flex-row md:flex-wrap md:items-center lg:items-end">
      <h2 className="text-fg text-xl font-display flex items-center gap-2 md:shrink-0 max-md:min-h-11 max-md:pr-34 lg:pb-2.5">
        <ShelfIcon className="text-accent shrink-0" />
        {t('collection.title')}
      </h2>
      {view === 'owned' && !isFirstVisit ? (
        <button
          type="button"
          className="primary-button absolute right-0 top-0 px-3 text-sm md:hidden"
          onClick={onAddCards}
        >
          <LuPlus aria-hidden="true" />
          {t('collection.addShort')}
        </button>
      ) : null}

      {/* Beside the title from lg, so a tab stays where it was clicked: centred, both moved
          when "Add cards" left the row with the wishlist. Last below lg, on the rule. */}
      <div
        ref={tabs.rootRef}
        className="sliding-tabs order-last lg:order-none flex w-full lg:w-auto lg:flex-1 lg:pl-6 items-end gap-1"
      >
        {tabs.mark ? <span aria-hidden="true" className="zone-divider-mark" style={tabs.mark} /> : null}
        {viewTab('owned', <ShelfIcon className="text-xs" />, t('collection.owned'), ownedCount)}
        {viewTab('wishlist', <RibbonIcon className="text-xs" />, t('collection.wishlist'), wishlistCount)}
      </div>

      {/* Below lg: compact buttons filling the row, on two where they do not fit. The view picker
          lives here rather than in the filter panel, so collapsing the panel cannot strand
          someone inside the binder with no way back to the grid. */}
      <div
        className={
          isFirstVisit
            ? 'hidden'
            : `flex flex-wrap gap-2 w-full max-md:*:flex-auto md:w-auto md:ml-auto md:items-center lg:ml-0 lg:pb-2 ${isLoading ? 'invisible' : ''}`
        }
      >
        {view === 'owned' ? (
          <button
            type="button"
            className="primary-button px-3 text-sm whitespace-nowrap max-md:hidden"
            onClick={onAddCards}
          >
            <LuPlus aria-hidden="true" />
            {t('collection.addCards')}
          </button>
        ) : null}
        {children}
      </div>
    </div>
  );
}

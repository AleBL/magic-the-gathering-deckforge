import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuBookmark, LuCoins, LuLibrary, LuSparkles } from 'react-icons/lu';
import { SearchSortOrder } from '../../hooks/useCardSearch';
import { dispatchPendingAction } from '../../hooks/usePendingAction';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import { fetchLatestSetCode } from '../../services/latestSet';
import { useCollectionSettings } from '../../store/useCollectionSettings';

interface SearchStartShelfProps {
  /** Fills the search box with a query (and an order) and searches at once. */
  readonly onSearch: (query: string, order?: SearchSortOrder) => void;
}

/**
 * Starting points for an empty search, above the browse list: the newest set, cards up to one
 * unit of the collection's currency (most played first), and the cards the collection holds or
 * wants, which live in the collection tab. Each search lands in the box as Scryfall syntax, so it
 * can be refined from there.
 */
export function SearchStartShelf({ onSearch }: SearchStartShelfProps) {
  const { t } = useTranslation();
  const currency = useCollectionSettings((state) => state.currency);
  const [isFindingSet, setIsFindingSet] = useState(false);
  const titleId = useId();

  const openNewestSet = async () => {
    setIsFindingSet(true);
    const code = await fetchLatestSetCode();
    setIsFindingSet(false);
    // Without the set list, the newest main-set cards first is the nearest answer.
    if (code) onSearch(`e:${code}`);
    else onSearch('(st:expansion or st:core)', 'released');
  };

  const openCollection = (view: 'owned' | 'wishlist') => {
    dispatchPendingAction(view === 'owned' ? 'show-collection-owned' : 'show-collection-wishlist');
    emitAppEvent(APP_EVENTS.navigateTab, 'collection');
  };

  const budget = currency === 'eur' ? '€1' : '$1';

  return (
    <section className="search-start" aria-labelledby={titleId}>
      <h2 id={titleId} className="section-label">
        {t('search.startTitle')}
      </h2>
      <div className="search-start-row">
        <button type="button" className="search-start-chip" onClick={openNewestSet} aria-busy={isFindingSet}>
          <LuSparkles aria-hidden="true" />
          {t('search.startLatestSet')}
        </button>
        <button type="button" className="search-start-chip" onClick={() => onSearch(`${currency}<=1`, 'edhrec')}>
          <LuCoins aria-hidden="true" />
          {t('search.startBudget', { price: budget })}
        </button>
        <button type="button" className="search-start-chip" onClick={() => openCollection('owned')}>
          <LuLibrary aria-hidden="true" />
          {t('search.startOwned')}
        </button>
        <button type="button" className="search-start-chip" onClick={() => openCollection('wishlist')}>
          <LuBookmark aria-hidden="true" />
          {t('search.startWishlist')}
        </button>
      </div>
    </section>
  );
}

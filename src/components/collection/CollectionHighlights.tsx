import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { CollectionEntry, Currency } from '../../types/Collection';
import { Card } from '../../types/Card';
import { formatCurrency, getEntryPrice } from '../../utils/collectionMath';
import { artView, cardArtCrop } from '../../utils/deckCover';
import { localizedCardName } from '../../utils/cardFaces';

interface CollectionHighlightsProps {
  readonly entries: CollectionEntry[];
  readonly currency: Currency;
  readonly onSelectCard: (card: Card) => void;
}

const RARITIES = ['mythic', 'rare', 'uncommon', 'common'] as const;

/** The six most valuable cards owned, and how the collection's worth splits by rarity. */
export function CollectionHighlights({ entries, currency, onSelectCard }: CollectionHighlightsProps) {
  const { t } = useTranslation();
  const { dearest, byRarity } = useMemo(() => {
    const priced = entries
      .map((entry) => ({ entry, unit: getEntryPrice(entry, currency)?.price ?? 0 }))
      .filter(({ entry, unit }) => entry.quantity > 0 && unit > 0);
    const worth = (list: typeof priced) => list.reduce((sum, { entry, unit }) => sum + unit * entry.quantity, 0);
    const total = worth(priced);
    return {
      dearest: [...priced].sort((a, b) => b.unit - a.unit).slice(0, 6),
      byRarity: RARITIES.map((rarity) => ({
        rarity,
        share: worth(priced.filter(({ entry }) => entry.card.rarity === rarity)) / total
      })).filter(({ share }) => share > 0)
    };
  }, [entries, currency]);

  if (dearest.length === 0) return null;

  return (
    <section className="collection-highlights" aria-labelledby="collection-highlights-title">
      <h3 id="collection-highlights-title" className="rule-heading font-display">
        {t('stats.topExpensiveCards')}
      </h3>
      <ul className="collection-jewels">
        {dearest.map(({ entry, unit }) => (
          <li key={entry.id}>
            <button type="button" onClick={() => onSelectCard(entry.card)}>
              <img src={cardArtCrop(entry.card)} alt="" style={artView(entry.card)} loading="lazy" />
              <span className="collection-jewel-name">{localizedCardName(entry.card)}</span>
              <span className="collection-jewel-price">{formatCurrency(unit, currency)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="worth-bar" aria-hidden="true">
        {byRarity.map(({ rarity, share }) => (
          <span key={rarity} data-rarity={rarity} style={{ flexGrow: share }} />
        ))}
      </div>
      <p className="worth-key">
        {byRarity.map(({ rarity, share }) => (
          <span key={rarity} data-rarity={rarity}>
            {t(`search.${rarity}`)} {Math.round(share * 100)}%
          </span>
        ))}
      </p>
    </section>
  );
}

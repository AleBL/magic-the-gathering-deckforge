import { ReactNode, useMemo } from 'react';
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
  /** The totals line, which heads the worth it is split into. */
  readonly totals?: ReactNode;
}

const RARITIES = ['mythic', 'rare', 'uncommon', 'common'] as const;

/** One band over the cards: what the collection is worth, how that splits by rarity, and the most valuable cards. */
export function CollectionHighlights({ entries, currency, onSelectCard, totals }: CollectionHighlightsProps) {
  const { t } = useTranslation();
  const { dearest, byRarity } = useMemo(() => {
    const priced = entries
      .map((entry) => ({ entry, unit: getEntryPrice(entry, currency)?.price ?? 0 }))
      .filter(({ entry, unit }) => entry.quantity > 0 && unit > 0);
    const worthOf = (list: typeof priced) => list.reduce((sum, { entry, unit }) => sum + unit * entry.quantity, 0);
    const total = worthOf(priced);
    return {
      dearest: [...priced].sort((a, b) => b.unit - a.unit).slice(0, 6),
      byRarity: RARITIES.map((rarity) => ({
        rarity,
        share: worthOf(priced.filter(({ entry }) => entry.card.rarity === rarity)) / total
      })).filter(({ share }) => share > 0)
    };
  }, [entries, currency]);

  if (dearest.length === 0) return null;

  return (
    <section className="collection-highlights" aria-labelledby="collection-highlights-title">
      <div className="collection-worth">
        {totals}
        <div className="worth-bar" aria-hidden="true">
          {byRarity.map(({ rarity, share }) => (
            <span key={rarity} data-rarity={rarity} style={{ flexGrow: share }} />
          ))}
        </div>
        <p className="worth-key">
          <b className="font-medium">{t('collection.worthOf')}</b>
          {byRarity.map(({ rarity, share }) => (
            <span key={rarity} data-rarity={rarity}>
              {t(`search.${rarity}`)} {Math.round(share * 100)}%
            </span>
          ))}
        </p>
      </div>
      <div>
        <h3 id="collection-highlights-title" className="mb-1.5 text-sm font-medium text-fg-secondary">
          {t('stats.topExpensiveCards')}
        </h3>
        <ul className="collection-jewels">
          {dearest.map(({ entry, unit }) => (
            <li key={entry.id}>
              <button type="button" onClick={() => onSelectCard(entry.card)} title={localizedCardName(entry.card)}>
                <img src={cardArtCrop(entry.card)} alt="" style={artView(entry.card)} loading="lazy" />
                <span className="collection-jewel-name">{localizedCardName(entry.card)}</span>
                <span className="collection-jewel-price">{formatCurrency(unit, currency)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

import { CSSProperties, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { formatNumber, formatPrice } from '../../utils/numberFormat';

const TIERS = [
  { key: 'mythic', labelKey: 'stats.rarityMythic' },
  { key: 'rare', labelKey: 'stats.rarityRare' },
  { key: 'uncommon', labelKey: 'stats.rarityUncommon' },
  { key: 'common', labelKey: 'stats.rarityCommon' }
] as const;

/** A share too small to round to one still is one: "0%" beside a price reads as a mistake. */
const shareOf = (value: number) => (value > 0 && value < 0.005 ? '<1%' : `${formatNumber(value * 100, 0)}%`);

/** Each rarity's share of the cards over its share of the price, in the colors printed on the cards. */
export function RarityCost({ cards }: { readonly cards: Card[] }) {
  const { t } = useTranslation();
  const rows = useMemo(
    () =>
      TIERS.map((tier) => {
        const own = cards.filter((card) => card.rarity === tier.key);
        const price = own.reduce((sum, card) => sum + (parseFloat(card.prices?.usd ?? '') || 0), 0);
        return { ...tier, count: own.length, price };
      }).filter((row) => row.count > 0),
    [cards]
  );
  const count = rows.reduce((sum, row) => sum + row.count, 0);
  const price = rows.reduce((sum, row) => sum + row.price, 0);
  if (count === 0) return null;

  const bands = [
    { key: 'cards', label: t('stats.rarityCards'), share: (row: (typeof rows)[number]) => row.count / count },
    ...(price > 0
      ? [{ key: 'price', label: t('stats.rarityPrice'), share: (row: (typeof rows)[number]) => row.price / price }]
      : [])
  ];

  return (
    <section className="space-y-4" aria-labelledby="rarity-cost-title">
      <h3 id="rarity-cost-title" className="rule-heading font-display">
        {t('stats.rarityBreakdown')}
      </h3>
      <div className="rarity-bands" aria-hidden="true">
        {bands.map((band) => (
          <div key={band.key} className="rarity-band">
            <span className="rarity-band-label">{band.label}</span>
            <span className="rarity-band-bar">
              {rows.map((row) => (
                <span
                  key={row.key}
                  className="rarity-part"
                  data-rarity={row.key}
                  style={{ '--share': band.share(row) } as CSSProperties}
                />
              ))}
            </span>
          </div>
        ))}
      </div>
      <ul className="rarity-rows">
        {rows.map((row) => (
          <li key={row.key} data-rarity={row.key}>
            <span className="rarity-gem" aria-hidden="true" />
            <span className="flex-1">{t(row.labelKey)}</span>
            <span className="rarity-row-count">{t('stats.rarityRow', { count: row.count })}</span>
            <span className="rarity-row-price">
              {formatPrice(row.price, 'usd')}
              {price > 0 ? <small>{shareOf(row.price / price)}</small> : null}
            </span>
          </li>
        ))}
      </ul>
      {price > 0 ? <p className="text-sm text-fg-muted">{t('stats.rarityHint')}</p> : null}
    </section>
  );
}

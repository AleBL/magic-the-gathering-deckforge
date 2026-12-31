import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { EnglishPrices, needsEnglishPrice } from '../../services/printingPrices';
import { useCollectionSettings } from '../../store/useCollectionSettings';
import { formatCurrency } from '../../utils/collectionMath';
import { localizedCardName } from '../../utils/cardFaces';

interface CardPrintCaptionProps {
  readonly card: Card;
  /** The English printing's prices, for a printing with none: absent while still asked for. */
  readonly englishPrices?: EnglishPrices | null;
  /** Names the printing's language when it is not English: owned copies of a card can differ by it alone. */
  readonly showLanguage?: boolean;
}

/**
 * A search result's printing and price, between the card and its Add: the set code and rarity
 * on the left, the price in gilt on the right, in the collection's currency. Building to a budget
 * or choosing between printings no longer means opening each card.
 */
export const CardPrintCaption = memo(function CardPrintCaption({
  card,
  englishPrices,
  showLanguage = false
}: CardPrintCaptionProps) {
  const { t } = useTranslation();
  const currency = useCollectionSettings((state) => state.currency);

  const own = currency === 'eur' ? card.prices?.eur : card.prices?.usd;
  const english = englishPrices ? (currency === 'eur' ? englishPrices.eur : englishPrices.usd) : null;
  const raw = own || english;
  const isPending = !own && englishPrices === undefined && needsEnglishPrice(card);

  let price: string | null = null;
  let priceTitle: string | undefined;
  if (raw) {
    price = formatCurrency(parseFloat(raw), currency);
    if (!own) priceTitle = t('search.englishPriceHint');
  } else if (!isPending) {
    price = t('search.noPriceShort');
    priceTitle = t('search.noPrice');
  }

  return (
    <>
      <p className="card-name-caption" title={localizedCardName(card)} aria-hidden="true">
        {localizedCardName(card)}
      </p>
      <p className="card-print-caption">
        <span
          className="card-print-caption-set"
          title={`${card.set_name ?? card.set?.toUpperCase()} · ${t(`search.${card.rarity}`, { defaultValue: card.rarity })}`}
        >
          <span className="rarity-gem" data-rarity={card.rarity} aria-hidden="true" />
          {card.set?.toUpperCase()}
          {showLanguage && card.lang && card.lang !== 'en' ? ` ${card.lang.toUpperCase()}` : ''}
          <span className="card-print-caption-rarity">
            {' '}
            {t(`search.${card.rarity}`, { defaultValue: card.rarity })}
          </span>
        </span>
        {price ? (
          <span className="card-print-caption-price" data-none={!raw || undefined} title={priceTitle}>
            {price}
          </span>
        ) : null}
      </p>
    </>
  );
});

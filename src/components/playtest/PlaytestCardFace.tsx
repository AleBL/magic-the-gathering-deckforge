import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { localizedCardName } from '../../utils/cardFaces';
import { getCardImageUrl } from '../../utils/cardImage';

/** The card's picture, or its name and rarity while there is none. */
export function PlaytestCardFace({ card }: { card: Card }) {
  const { t } = useTranslation();
  const imageUrl = getCardImageUrl(card);
  const name = localizedCardName(card);

  if (imageUrl) {
    return <img src={imageUrl} alt={name} className="w-full h-full object-cover pointer-events-none" loading="lazy" />;
  }
  return (
    <div className="w-full h-full p-2 flex flex-col justify-between text-left bg-surface-2">
      <span className="text-xs font-semibold text-white bg-black/50 p-1 rounded leading-tight line-clamp-3 shadow-md">
        {name}
      </span>
      <span className="text-xs font-semibold text-fg-secondary capitalize">
        {t(`search.${card.rarity}`, { defaultValue: card.rarity })}
      </span>
    </div>
  );
}

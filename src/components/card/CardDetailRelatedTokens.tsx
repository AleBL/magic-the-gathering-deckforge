import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { getCardImageUrl } from '../../utils/deckGrouping';
import { localizedCardName } from '../../utils/cardFaces';

interface CardDetailRelatedTokensProps {
  relatedTokens: Card[];
  onCardClick: (card: Card) => void;
}

export function CardDetailRelatedTokens({ relatedTokens, onCardClick }: CardDetailRelatedTokensProps) {
  const { t } = useTranslation();

  if (relatedTokens.length === 0) return null;

  return (
    <div className="pt-2.5 mt-1">
      <h3 className="rule-heading font-display mb-3 select-none">{t('tokens.relatedTokens')}</h3>
      <div className="flex flex-wrap gap-2">
        {relatedTokens.map((token) => (
          <button
            type="button"
            key={token.id}
            onClick={() => onCardClick(token)}
            className="group relative w-16 md:w-20 rounded-lg overflow-hidden border border-line hover:border-accent/50 transition shadow-sm hover:shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-focus"
            title={localizedCardName(token)}
          >
            {getCardImageUrl(token) ? (
              <img
                src={getCardImageUrl(token)}
                alt={localizedCardName(token)}
                className="w-full h-auto object-cover transform transition-transform duration-300"
                loading="lazy"
              />
            ) : (
              <div className="w-full aspect-[2.5/3.5] bg-surface-2 flex items-center justify-center p-1">
                <span className="text-xs text-center font-medium text-fg-muted line-clamp-3">
                  {localizedCardName(token)}
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-200" />
          </button>
        ))}
      </div>
    </div>
  );
}

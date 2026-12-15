import { useTranslation } from 'react-i18next';
import { LuExternalLink } from 'react-icons/lu';
import { Card } from '../../types/Card';
import { GATHERER_FAVICON_URL, SCRYFALL_FAVICON_URL } from '../../constants/urls';
import { useDeckStore } from '../../store/useDeckStore';

interface CardDetailActionsProps {
  card: Card;
  isDeckCard: boolean;
  isToken: boolean;
  onAddCardToDeck?: () => void;
}

export function CardDetailActions({ card, isDeckCard, isToken, onAddCardToDeck }: CardDetailActionsProps) {
  const { t } = useTranslation();
  // The button says where the card goes: "+ Deck" left it to a toast after the click.
  const targetId = useDeckStore((state) => state.editingDeck.deckId);
  const targetName = useDeckStore((state) => state.editingDeck.deckName);
  const target = targetId ? targetName || t('deck.unnamedDeck') : null;
  const addLabel = target ? t('cardDetails.addToDeckNamed', { deck: target }) : t('cardDetails.addToDeckNew');

  return (
    // The dialog's footer, below its scroller: the card sheet scrolls through art, text and
    // legality, and "Add to deck" used to be the last thing in it, under the toast.
    <div className="flex shrink-0 flex-row items-center justify-between w-full pt-4 border-t border-line max-sm:pb-[env(safe-area-inset-bottom,0px)]">
      <div className="flex gap-2">
        <a
          href={card.scryfall_uri}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-accent-soft text-accent hover:bg-accent-soft transition-colors border border-line-strong"
          title={t('export.scryfall')}
        >
          <img
            src={SCRYFALL_FAVICON_URL}
            alt={t('export.scryfall')}
            className="w-3 h-3 opacity-70"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
          {t('export.scryfall')}
          <LuExternalLink className="text-xs opacity-60" />
        </a>
        {card.related_uris?.gatherer && (
          <a
            href={card.related_uris.gatherer}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-surface-2 text-fg-secondary hover:bg-surface-2 transition-colors border border-line"
            title={t('export.gatherer')}
          >
            <img
              src={GATHERER_FAVICON_URL}
              alt={t('export.gatherer')}
              className="w-3 h-3 opacity-70"
              onError={(e) => (e.currentTarget.style.display = 'none')}
            />
            <LuExternalLink className="text-xs opacity-60" />
            {t('export.gatherer')}
          </a>
        )}
      </div>

      {!isDeckCard && !isToken && onAddCardToDeck && (
        <button
          type="button"
          onClick={onAddCardToDeck}
          className="primary-button text-sm py-2 px-5 ml-auto shadow-md flex items-center gap-2 font-semibold min-w-0 max-w-[60%]"
          title={addLabel}
        >
          <span className="truncate">{addLabel}</span>
        </button>
      )}
    </div>
  );
}

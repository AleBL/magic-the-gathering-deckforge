import { ReactNode } from 'react';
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
  /** Previous and next card, in the footer's middle. */
  steps?: ReactNode;
}

/**
 * The card's pages on Scryfall and Gatherer. In the sheet's footer from sm up; on a phone at the
 * end of the card's text instead (the sheet renders it there), so "Add to <deck>" has the
 * footer's whole width: beside the two links it was cut to "Adicionar a u…".
 */
export function CardExternalLinks({ card, className = '' }: { card: Card; className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      <a
        href={card.scryfall_uri}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1.5 px-3 py-1.5 max-sm:min-h-11 rounded-lg text-xs font-medium bg-accent-soft text-accent hover:bg-accent-soft transition-colors border border-line-strong"
        title={t('export.scryfall')}
      >
        <img
          src={SCRYFALL_FAVICON_URL}
          alt=""
          className="w-3 h-3 opacity-70"
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
        {t('export.scryfall')}
        <LuExternalLink className="text-xs opacity-60" aria-hidden="true" />
      </a>
      {card.related_uris?.gatherer && (
        <a
          href={card.related_uris.gatherer}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 max-sm:min-h-11 rounded-lg text-xs font-medium bg-surface-2 text-fg-secondary hover:bg-surface-2 transition-colors border border-line"
          title={t('export.gatherer')}
        >
          <img
            src={GATHERER_FAVICON_URL}
            alt=""
            className="w-3 h-3 opacity-70"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
          {t('export.gatherer')}
          <LuExternalLink className="text-xs opacity-60" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

export function CardDetailActions({ card, isDeckCard, isToken, onAddCardToDeck, steps }: CardDetailActionsProps) {
  const { t } = useTranslation();
  // The button says where the card goes: "+ Deck" left it to a toast after the click.
  const targetId = useDeckStore((state) => state.editingDeck.deckId);
  const targetName = useDeckStore((state) => state.editingDeck.deckName);
  const target = targetId ? targetName || t('deck.unnamedDeck') : null;
  const addLabel = target ? t('cardDetails.addToDeckNamed', { deck: target }) : t('cardDetails.addToDeckNew');
  const canAdd = !isDeckCard && !isToken && Boolean(onAddCardToDeck);

  return (
    // The dialog's footer, below its scroller: the card sheet scrolls through art, text and
    // legality, and "Add to deck" used to be the last thing in it, under the toast. On a phone it
    // holds only that button, so with nothing to add it is not drawn there at all.
    <div
      className={`flex shrink-0 flex-row items-center justify-between gap-2 w-full pt-4 border-t border-line max-sm:pb-[env(safe-area-inset-bottom,0px)] ${
        canAdd ? '' : 'max-sm:hidden'
      }`}
    >
      <CardExternalLinks card={card} className="max-sm:hidden" />
      {steps}

      {canAdd && (
        <button
          type="button"
          onClick={onAddCardToDeck}
          className="primary-button text-sm py-2 px-5 shadow-md flex items-center justify-center gap-2 font-semibold min-w-0 max-w-[60%] max-sm:flex-1 max-sm:max-w-none max-sm:min-h-11"
          title={addLabel}
        >
          <span className="truncate">{addLabel}</span>
        </button>
      )}
    </div>
  );
}

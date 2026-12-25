import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuPackageCheck, LuPlus, LuX } from 'react-icons/lu';
import { WandIcon } from '../icons';
import { Card } from '../../types/Card';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { fetchDeckSuggestions } from '../../services/suggestionService';
import { getCardImageUrl } from '../../utils/deckGrouping';
import { localizedCardName } from '../../utils/cardFaces';
import { NESTED_CARD_DETAIL_Z_INDEX } from '../../constants';
import CardDetailModal from '../card/CardDetailModal';
import ErrorState from '../ui/ErrorState';
import { SegmentedControl } from '../ui/SegmentedControl';
import { useCollectionOwnership } from '../../hooks/useCollectionOwnership';
import { useCollectionSettings } from '../../store/useCollectionSettings';
import { formatCurrency } from '../../utils/collectionMath';

/** What "cheap" means in the filter, in the collection's currency. */
const CHEAP = 2;

interface DeckSuggestionsModalProps {
  cards: Card[];
  format?: string;
  onAddToDeck: (card: Card) => void;
  onClose: () => void;
}

/** Suggests cards from Scryfall that fit the current deck's colors, with quick-add. */
export default function DeckSuggestionsModal({ cards, format, onAddToDeck, onClose }: DeckSuggestionsModalProps) {
  const { t } = useTranslation();
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  const [detailCard, setDetailCard] = useState<Card | null>(null);

  // Escape belongs to the card detail while it is open, so the suggestion list does not
  // close out from under it.
  useEscapeKey(onClose, !detailCard);

  const [suggestions, setSuggestions] = useState<Card[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState<'all' | 'owned' | 'cheap'>('all');
  const { owns } = useCollectionOwnership();
  const currency = useCollectionSettings((state) => state.currency);
  const priceOf = (card: Card) => parseFloat((currency === 'eur' ? card.prices?.eur : card.prices?.usd) ?? '') || null;
  // The deck as it was when the window opened: each add changed it, and the whole list loaded again
  // under the pointer.
  const [cardsAtOpen] = useState(cards);
  const [added, setAdded] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setHasFailed(false);
    fetchDeckSuggestions(cardsAtOpen, format)
      .then((result) => active && setSuggestions(result))
      .catch(() => active && setHasFailed(true))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [cardsAtOpen, format, attempt]);

  const handleAdd = (card: Card) => {
    onAddToDeck(card);
    setAdded((prev) => new Set(prev).add(card.id));
  };

  const byFilter = {
    all: suggestions,
    owned: suggestions.filter(owns),
    cheap: suggestions.filter((card) => {
      const price = priceOf(card);
      return price !== null && price <= CHEAP;
    })
  };
  const shown = byFilter[filter];
  const addButton = (card: Card) => (
    <button
      type="button"
      onClick={() => handleAdd(card)}
      disabled={added.has(card.id)}
      aria-label={`${t(added.has(card.id) ? 'deck.suggestionAdded' : 'deck.addSuggestion')}: ${localizedCardName(card)}`}
      className="suggestion-add"
      data-added={added.has(card.id) || undefined}
    >
      {added.has(card.id) ? <LuCheck aria-hidden="true" /> : <LuPlus aria-hidden="true" />}
      <span>{t(added.has(card.id) ? 'deck.suggestionAdded' : 'deck.addSuggestion')}</span>
    </button>
  );
  const facts = (card: Card) => {
    const price = priceOf(card);
    return (
      <span className="suggestion-facts">
        {owns(card) ? (
          <span className="suggestion-owned">
            <LuPackageCheck aria-hidden="true" />
            {t('deck.suggestionsOwned')}
          </span>
        ) : null}
        <span className="text-gilt tabular-nums font-semibold">
          {price === null ? '' : formatCurrency(price, currency)}
        </span>
      </span>
    );
  };

  return (
    // Backdrop click is a mouse-only convenience; Escape and the close button cover keyboard users.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className="modal-overlay z-[var(--z-overlay)]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* The height cap and the scroll container below are what keep a long suggestion
          list inside the viewport: the grid used to grow past the bottom of the screen
          with no way to reach the cards under the fold. */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deck-suggestions-title"
        className="modal-container sm:max-w-5xl w-full max-h-[85vh] flex flex-col animate-fadeIn"
      >
        <div className="flex items-center justify-between mb-4 shrink-0">
          <h3 id="deck-suggestions-title" className="modal-title">
            <WandIcon aria-hidden="true" />
            {t('deck.suggestionsTitle')}
          </h3>
          <button type="button" onClick={onClose} className="modal-close-btn" aria-label={t('common.close')}>
            <LuX />
          </button>
        </div>

        <p className="mb-3 shrink-0 text-sm text-fg-secondary">{t('deck.suggestionsHint')}</p>

        {isLoading ? (
          <p className="text-sm text-fg-muted text-center py-8">{t('deck.suggestionsLoading')}</p>
        ) : hasFailed ? (
          <ErrorState message={t('deck.suggestionsError')} onRetry={() => setAttempt((count) => count + 1)} />
        ) : suggestions.length === 0 ? (
          <p className="text-sm text-fg-muted text-center py-8">{t('deck.suggestionsEmpty')}</p>
        ) : (
          <>
            <div className="mb-4 w-fit max-w-full shrink-0">
              <SegmentedControl
                ariaLabel={t('deck.suggestionsTitle')}
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'all', label: `${t('deck.suggestionsAll')} (${suggestions.length})` },
                  { value: 'owned', label: `${t('deck.suggestionsOwned')} (${byFilter.owned.length})` },
                  {
                    value: 'cheap',
                    label: `${t('deck.suggestionsCheap', { price: formatCurrency(CHEAP, currency) })} (${byFilter.cheap.length})`
                  }
                ]}
              />
            </div>
            {/* `min-h-0` is what lets this pane shrink inside the flex column; without it the
                grid dictates the height and the cap above never applies. */}
            <div className="flex-1 min-h-0 overflow-y-auto -mx-1 px-1">
              {shown.length === 0 ? (
                <p className="text-sm text-fg-muted text-center py-8">{t('deck.suggestionsNone')}</p>
              ) : (
                <ul className="suggestion-grid">
                  {shown.map((card) => (
                    <li key={card.id} className="suggestion-card">
                      <button
                        type="button"
                        onClick={() => setDetailCard(card)}
                        title={t('cardDetails.viewCardDetails')}
                        aria-label={localizedCardName(card)}
                        className="suggestion-picture"
                      >
                        {getCardImageUrl(card) ? (
                          <img src={getCardImageUrl(card)} alt="" loading="lazy" />
                        ) : (
                          <span className="p-2 text-sm text-fg">{localizedCardName(card)}</span>
                        )}
                      </button>
                      {facts(card)}
                      {addButton(card)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>

      {detailCard ? (
        <CardDetailModal
          card={detailCard}
          imageUrl={getCardImageUrl(detailCard)}
          onAddToDeck={handleAdd}
          onClose={() => setDetailCard(null)}
          zIndex={NESTED_CARD_DETAIL_Z_INDEX}
        />
      ) : null}
    </div>
  );
}

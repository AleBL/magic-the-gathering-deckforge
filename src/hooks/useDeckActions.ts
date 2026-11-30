import { logger } from '../utils/logger';
import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import * as Scry from 'scryfall-sdk';
import { Card } from '../types/Card';
import { DeckRelatedToken } from '../types/Deck';
import { ShowToastFn } from '../types/Toast';
import { useDeckStore } from '../store/useDeckStore';
import { translateCards } from '../utils/translationHelper';
import { isTokenPart, mentionsTokenCreation, uniqueTokenId, withoutKnownTokens } from '../utils/tokenCards';

/**
 * The tokens a card makes, translated. Cards added from a search carry no `all_parts`, so the
 * full card is only re-fetched when its text suggests there is something to find.
 */
async function fetchRelatedTokens(card: Card, language: string): Promise<DeckRelatedToken[]> {
  let allParts = card.all_parts;
  if (!allParts) {
    if (!mentionsTokenCreation(card)) return [];
    const fullCard = (await Scry.Cards.byName(card.name)) as Card;
    allParts = fullCard.all_parts || [];
  }

  const tokenParts = allParts.filter((part) => isTokenPart(part) && part.id !== card.id && part.name !== card.name);
  const tokens: DeckRelatedToken[] = [];

  await Promise.all(
    tokenParts.map(async (part) => {
      try {
        const fetchedCard = (await Scry.Cards.byId(part.id)) as unknown as Card;
        if (!fetchedCard) return;
        const translated = await translateCards([fetchedCard], language);
        tokens.push({
          tokenCard: translated[0] || fetchedCard,
          generatorCardName: card.printed_name || card.name,
          isActive: true
        });
      } catch (tokenFetchError) {
        logger.error('Failed to fetch related token for deck card:', tokenFetchError);
      }
    })
  );

  return tokens;
}

export function useDeckActions(showToast: ShowToastFn) {
  const { t, i18n } = useTranslation();

  const addCard = useDeckStore((state) => state.addCard);
  const removeCard = useDeckStore((state) => state.removeCard);
  const setCurrentDeckRelatedTokens = useDeckStore((state) => state.setCurrentDeckRelatedTokens);

  /** Resolves to false when the lookup failed, so the caller can say so. */
  const loadRelatedTokens = useCallback(
    async (card: Card) => {
      try {
        const newTokens = await fetchRelatedTokens(card, i18n.language || 'en');
        if (newTokens.length > 0) {
          setCurrentDeckRelatedTokens((previous) => [...previous, ...withoutKnownTokens(previous, newTokens)]);
        }
        return true;
      } catch (error) {
        logger.error('Failed to fetch related tokens for added card:', error);
        return false;
      }
    },
    [i18n.language, setCurrentDeckRelatedTokens]
  );

  const handleAddToDeck = useCallback(
    async (card: Card) => {
      addCard(card);
      // Name the deck and its new size: with autosave the first add starts a deck, and the
      // toast is the only place that says which one the card went into.
      const { editingDeck, currentDeck } = useDeckStore.getState();
      showToast(
        t('cardDetails.addedToDeck', {
          card: card.name,
          deck: editingDeck.deckName || t('deck.unnamedDeck'),
          count: currentDeck.length
        }),
        'success',
        undefined,
        // Adds update one toast ("…(37)", "…(38)") rather than stacking a copy per click.
        { key: 'deck-add' }
      );

      // The card is in the deck either way. An error toast here used to replace the
      // confirmation, which read as a failed add.
      const tokensLoaded = await loadRelatedTokens(card);
      if (!tokensLoaded) showToast(`${card.name}: ${t('cardDetails.cardAddedTokensLater')}`, 'info');
    },
    [addCard, loadRelatedTokens, showToast, t]
  );

  const handleAddTokenToDeck = useCallback(
    (tokenCard: Card) => {
      const newToken: DeckRelatedToken = {
        tokenCard: { ...tokenCard, id: uniqueTokenId(tokenCard.id.split('-')[1] || tokenCard.id) },
        generatorCardName: t('common.manualAddition'),
        isActive: true
      };
      setCurrentDeckRelatedTokens((previous) => [...previous, ...withoutKnownTokens(previous, [newToken])]);
      showToast(`${tokenCard.name}: ${t('tokens.tokenAdded')}`);
    },
    [setCurrentDeckRelatedTokens, showToast, t]
  );

  // A row's delete button removes every copy, one call per copy. Calls for the same card in the
  // same tick are folded into one toast, so its Undo puts back all of them and not just the last.
  const pendingRemoval = useRef<{ id: string; cards: Card[] } | null>(null);

  const handleRemoveFromDeckWithToast = useCallback(
    (cardToRemove: Card) => {
      const removedCard = removeCard(cardToRemove.id);
      if (!removedCard) return;

      const current = pendingRemoval.current;
      const batch = current?.id === cardToRemove.id ? current : { id: cardToRemove.id, cards: [] as Card[] };
      batch.cards.push(cardToRemove);
      if (batch !== current) {
        pendingRemoval.current = batch;
        queueMicrotask(() => {
          if (pendingRemoval.current === batch) pendingRemoval.current = null;
        });
      }

      const count = batch.cards.length;
      const message = count > 1 ? t('cardDetails.copiesRemoved', { count }) : t('cardDetails.cardRemoved');
      showToast(
        `${cardToRemove.name}: ${message}`,
        'info',
        {
          label: t('common.undo'),
          onClick: () => {
            batch.cards.forEach((card) => addCard(card));
            showToast(`${cardToRemove.name}: ${t('cardDetails.cardAdded')}`);
            // Removing the last copy drops the card's tokens; putting it back brings them back.
            void loadRelatedTokens(cardToRemove);
          }
        },
        // One toast per row being emptied: each copy's removal updates it.
        { key: `remove:${cardToRemove.id}` }
      );
    },
    [addCard, loadRelatedTokens, removeCard, showToast, t]
  );

  return {
    handleAddToDeck,
    handleAddTokenToDeck,
    handleRemoveFromDeckWithToast
  };
}

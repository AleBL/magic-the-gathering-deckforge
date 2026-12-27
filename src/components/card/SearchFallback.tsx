import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { SnuffedIcon } from '../icons';
import { db } from '../../db/database';
import { Card } from '../../types/Card';
import useOnlineStatus from '../../hooks/useOnlineStatus';
import { explainEmptySearch } from '../../utils/scryfallSearch';
import { plainText } from '../../utils/plainText';
import { localizedCardName } from '../../utils/cardFaces';

const RETRY_SECONDS = 30;
const MAX_LOCAL_CARDS = 60;

interface SearchFallbackProps {
  /** What the player typed: this device's cards are found by name. */
  query: string;
  /** The whole Scryfall query, to ask whether it answers again. */
  scryfallQuery: string;
  /** The search's filters, over this device's cards. */
  narrow: (cards: Card[]) => Card[];
  /** Runs the search again, in place of this. */
  onRetry: () => void;
  /** The grid for the cards found on this device. */
  children: (cards: Card[]) => ReactNode;
}

/**
 * A search Scryfall did not answer: why, in one line, and meanwhile the same name looked up in the
 * decks and the collection. It asks again by itself every half minute, and at once when the
 * connection returns, but only a real answer takes the local cards away.
 */
export function SearchFallback({ query, scryfallQuery, narrow, onRetry, children }: SearchFallbackProps) {
  const { t } = useTranslation();
  const isOnline = useOnlineStatus();
  const [secondsLeft, setSecondsLeft] = useState(isOnline ? RETRY_SECONDS : 0);
  const latestRetry = useRef(onRetry);
  latestRetry.current = onRetry;
  const decks = useLiveQuery(() => db.decks.toArray());
  const owned = useLiveQuery(() => db.collection.toArray());

  useEffect(() => {
    if (!isOnline) {
      setSecondsLeft(0);
      return undefined;
    }
    if (secondsLeft > 0) {
      const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
    let hasLeft = false;
    void explainEmptySearch(scryfallQuery, 1).then((reason) => {
      if (hasLeft) return;
      if (reason === null || reason === 'search.error') latestRetry.current();
      else setSecondsLeft(RETRY_SECONDS);
    });
    return () => {
      hasLeft = true;
    };
  }, [secondsLeft, isOnline, scryfallQuery]);

  const cards = useMemo(() => {
    if (!decks || !owned) return null;
    const name = plainText(query);
    const byName = new Map<string, Card>();
    // Before one printing stands for the card: the filters ask about printings too, by rarity.
    for (const card of narrow([...owned.map((entry) => entry.card), ...decks.flatMap((deck) => deck.cards)])) {
      if (!byName.has(card.name) && plainText(`${card.name} ${localizedCardName(card)}`).includes(name))
        byName.set(card.name, card);
    }
    return [...byName.values()];
  }, [query, narrow, owned, decks]);

  return (
    <>
      <div className="search-fallback">
        <SnuffedIcon aria-hidden="true" />
        <p>
          <strong role="status">{isOnline ? t('search.fallbackBusy') : t('search.fallbackOffline')}</strong>{' '}
          {isOnline ? t('search.fallbackRetry', { seconds: secondsLeft }) : t('search.fallbackOfflineNote')}
        </p>
        <button type="button" className="secondary-button" onClick={onRetry}>
          {t('common.tryAgain')}
        </button>
      </div>
      {cards ? (
        <>
          <h2 className="deck-group-heading mb-3">
            <span className="section-label">{t('search.onThisDevice')}</span>
            <span className="font-book text-base text-fg-secondary">
              {cards.length > MAX_LOCAL_CARDS
                ? t('search.resultCountMore', { count: MAX_LOCAL_CARDS })
                : t('search.resultCount', { count: cards.length })}
            </span>
          </h2>
          {cards.length > 0 ? (
            children(cards.slice(0, MAX_LOCAL_CARDS))
          ) : (
            <p className="text-sm text-fg-secondary">{t('search.onThisDeviceNone')}</p>
          )}
        </>
      ) : null}
    </>
  );
}

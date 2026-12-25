import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { LuChevronDown, LuCircleCheck, LuX } from 'react-icons/lu';
import { ShelfIcon } from '../icons';
import { db } from '../../db/database';
import { Card } from '../../types/Card';
import { CollectionEntry } from '../../types/Collection';
import { computeDeckCollectionGap, formatCurrency } from '../../utils/collectionMath';
import { useNoteList } from '../../hooks/useNoteList';
import { useCollectionSettings } from '../../store/useCollectionSettings';

interface DeckCollectionSummaryProps {
  cards: Card[];
}

/**
 * Stable fallback for the first render, before useLiveQuery resolves. A fresh `[]`
 * here would be a new reference every render and would invalidate the memo below.
 */
const NO_ENTRIES: CollectionEntry[] = [];

/** Compares the deck against the owned collection: how many cards are still to buy and the estimated cost. */
export function DeckCollectionSummary({ cards }: DeckCollectionSummaryProps) {
  const { t } = useTranslation();
  const currency = useCollectionSettings((state) => state.currency);
  const showDeckGap = useCollectionSettings((state) => state.showDeckGap);
  const setShowDeckGap = useCollectionSettings((state) => state.setShowDeckGap);
  const entries = useLiveQuery(() => db.collection.toArray(), []) ?? NO_ENTRIES;
  const { noteRef, isOpen: expanded, toggle, listTabIndex } = useNoteList<HTMLDivElement>();

  const gap = useMemo(() => computeDeckCollectionGap(cards, entries, currency), [cards, entries, currency]);

  // Dismissed for good, until switched back on in the deck's display options. Hooks above
  // still run, so the rule of hooks holds and the preference can flip without a remount.
  if (!showDeckGap) return null;
  if (gap.totalNeeded === 0) return null;

  const complete = gap.missingCopies === 0;
  const missingRows = gap.rows.filter((row) => row.missing > 0);

  return (
    <div ref={noteRef} className="deck-collection-summary">
      <div className="flex items-center gap-2 max-sm:flex-wrap">
        {complete ? (
          <LuCircleCheck className="text-success shrink-0" />
        ) : (
          <ShelfIcon className="text-warning shrink-0" />
        )}
        <span className="text-sm font-semibold text-fg">
          {complete ? (
            t('collection.deckComplete')
          ) : (
            <>
              <span className="deck-gap-long max-sm:hidden">
                {t('collection.deckMissing', {
                  count: gap.missingCopies,
                  value: formatCurrency(gap.missingValue, currency)
                })}
              </span>
              <span className="deck-gap-short sm:hidden">
                {t('collection.deckMissingShort', { count: gap.missingCopies })}
              </span>
              <span className="deck-gap-value">~{formatCurrency(gap.missingValue, currency)}</span>
            </>
          )}
        </span>
        {/* fg-muted drops under 4.5:1 on the dark warning tint; secondary holds on both. */}
        {/* On a phone the line keeps to the count and the shopping list. */}
        <span className="deck-gap-owned text-xs text-fg-secondary max-sm:hidden">
          {t('collection.deckOwnedOf', { owned: gap.totalOwned, total: gap.totalNeeded })}
        </span>
        {!complete && missingRows.length > 0 ? (
          <button
            type="button"
            onClick={toggle}
            aria-expanded={expanded}
            className="ml-auto relative touch-hitarea flex shrink-0 items-center gap-1 text-xs font-semibold text-warning hover:underline max-sm:min-h-11 max-sm:pl-2"
          >
            <span className="deck-gap-list max-sm:hidden">{t('collection.deckShoppingList')}</span>
            <span className="sr-only sm:hidden">{t('collection.deckShoppingListShort')}</span>
            <LuChevronDown className={`text-xs transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        ) : null}
        {/* No × on a phone, where the line has no room for it: the view options hide the note. */}
        <button
          type="button"
          onClick={() => setShowDeckGap(false)}
          title={t('collection.deckGapHide')}
          aria-label={t('collection.deckGapHide')}
          className={`${complete || missingRows.length === 0 ? 'ml-auto' : 'ml-1'} max-sm:hidden relative touch-hitarea flex shrink-0 items-center justify-center p-1.5 rounded text-fg-muted hover:text-fg-secondary hover:bg-surface-2 transition-colors`}
        >
          <LuX className="text-xs" />
        </button>
      </div>

      {expanded && !complete ? (
        <ul tabIndex={listTabIndex} className="mt-2 pt-2 border-t border-line flex flex-col gap-1">
          {missingRows.map((row) => (
            <li key={row.name} className="flex items-center justify-between text-xs text-fg-secondary">
              <span className="truncate">
                <span className="font-semibold tabular-nums">{row.missing}×</span> {row.name}
              </span>
              <span className="tabular-nums text-fg-muted shrink-0 ml-2">
                {row.unitPrice !== null ? formatCurrency(row.missingValue, currency) : '—'}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

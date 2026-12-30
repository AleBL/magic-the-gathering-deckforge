import { localizedCardName } from '../../utils/cardFaces';
import { RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck } from 'react-icons/lu';
import { RibbonIcon, RibbonOutlineIcon } from '../icons';
import { useWindowedRows } from '../../hooks/useWindowedRows';
import { CollectionEntry } from '../../types/Collection';
import { Card } from '../../types/Card';
import { incrementOwned, toggleWishlist } from '../../services/collectionService';
import { fetchSetCards } from '../../services/setChecklist';
import { artView, cardArtCrop } from '../../utils/deckCover';

interface CollectionChecklistViewProps {
  /** The rows on screen while no set is chosen. */
  entries: CollectionEntry[];
  /** The whole collection: what is owned does not depend on the filters. */
  allEntries: CollectionEntry[];
  /** The collection's filters, for the chosen set's cards. */
  matchesCard: (card: Card) => boolean;
  /** The set picked in the collection's own filter. */
  setCode: string;
  onSelectCard: (card: Card) => void;
  scrollRef: RefObject<HTMLElement | null>;
}

/** One line of the checklist: a card of the collection, or of the chosen set not owned yet. */
interface ChecklistRow {
  readonly key: string;
  readonly card: Card;
  readonly quantity: number;
  readonly wishlist: boolean;
}

const printingKey = (set: string | undefined, collectorNumber: string | undefined) =>
  `${set ?? ''}#${collectorNumber ?? ''}`;

/**
 * The densest view: one thin row per card, for working through a box and ticking things off, or
 * checking a want list against what is already here.
 *
 * With a set chosen it is that set's whole list, in collector order, the cards still missing
 * unticked: ticking off a box needs the cards you do not have. With every set it lists the
 * collection itself (only what is here, so every row was ticked).
 *
 * The first mark says owned: ticked when there is a copy, and a click on an empty one adds the
 * first. It never unticks, because ownership is a count and unticking would destroy the number.
 * The wishlist is the bookmark at the end of the row; it used to be the first square, and read
 * as "owned".
 */
export function CollectionChecklistView({
  entries,
  allEntries,
  matchesCard,
  setCode,
  onSelectCard,
  scrollRef
}: CollectionChecklistViewProps) {
  const { t } = useTranslation();
  const [pending, setPending] = useState<string | null>(null);
  const [setCards, setSetCards] = useState<{ code: string; cards: Card[] | null } | null>(null);

  useEffect(() => {
    if (!setCode) return undefined;
    let cancelled = false;
    void fetchSetCards(setCode).then((cards) => {
      if (!cancelled) setSetCards({ code: setCode, cards });
    });
    return () => {
      cancelled = true;
    };
  }, [setCode]);

  const isLoading = Boolean(setCode) && setCards?.code !== setCode;
  const fetched = setCode && setCards?.code === setCode ? setCards.cards : null;

  const setRows = useMemo<ChecklistRow[]>(() => {
    if (!setCode || !fetched) {
      const shown = setCode ? entries.filter((entry) => entry.set === setCode) : entries;
      return [...shown]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((entry) => ({ key: entry.id, card: entry.card, quantity: entry.quantity, wishlist: entry.wishlist }));
    }
    const owned = new Map(allEntries.map((entry) => [printingKey(entry.set, entry.card.collector_number), entry]));
    return fetched.map((card) => {
      const entry = owned.get(printingKey(card.set, card.collector_number));
      return {
        key: entry?.id ?? card.id,
        card: entry?.card ?? card,
        quantity: entry?.quantity ?? 0,
        wishlist: entry?.wishlist ?? false
      };
    });
  }, [entries, allEntries, setCode, fetched]);

  // The filters narrow what is listed, never how much of the set the reader owns.
  const rows = setCode && fetched ? setRows.filter((row) => matchesCard(row.card)) : setRows;
  const ownedInSet = setRows.filter((row) => row.quantity > 0).length;

  const listRef = useRef<HTMLUListElement>(null);
  const shown = useWindowedRows({ count: rows.length, scrollRef, listRef, estimate: 47 });

  const handleToggle = async (row: ChecklistRow) => {
    setPending(row.key);
    try {
      await toggleWishlist(row.card);
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-fg-muted" aria-live="polite">
        {!setCode
          ? t('collection.checklistPickSet')
          : isLoading
            ? t('collection.checklistLoading')
            : fetched
              ? t('collection.checklistProgress', { owned: ownedInSet, total: setRows.length })
              : t('collection.checklistOffline')}
      </p>

      <ul
        ref={listRef}
        className="collection-rows checklist-rows"
        style={{ paddingTop: shown.before, paddingBottom: shown.after }}
      >
        {rows.slice(shown.start, shown.end).map((row, offset) => {
          const name = localizedCardName(row.card);
          return (
            <li
              key={row.key}
              {...shown.rowProps(shown.start + offset)}
              aria-setsize={rows.length}
              aria-posinset={shown.start + offset + 1}
              className="collection-row"
            >
              <button
                type="button"
                onClick={() => (row.quantity > 0 ? onSelectCard(row.card) : void incrementOwned(row.card))}
                aria-pressed={row.quantity > 0}
                title={row.quantity > 0 ? t('collection.owned') : t('collection.markOwned')}
                aria-label={`${t('collection.owned')}: ${name}`}
                className={`shrink-0 w-8 h-8 max-sm:size-11 flex items-center justify-center rounded-lg border transition-colors ${
                  row.quantity > 0
                    ? 'bg-gilt-fill border-gilt-line text-on-gilt'
                    : 'bg-surface-1 border-line-strong text-transparent hover:border-gilt-line'
                }`}
              >
                <LuCheck className="text-sm" aria-hidden="true" />
              </button>

              <span className="checklist-art" data-owned={row.quantity > 0 || undefined} aria-hidden="true">
                {cardArtCrop(row.card) ? (
                  <img src={cardArtCrop(row.card)} alt="" loading="lazy" style={artView(row.card)} />
                ) : null}
              </span>
              {setCode ? (
                <span className="w-10 shrink-0 text-xs tabular-nums text-fg-muted">
                  {row.card.collector_number ? `#${row.card.collector_number}` : ''}
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => onSelectCard(row.card)}
                className={`checklist-name flex-1 min-w-0 text-left text-sm font-medium truncate hover:text-accent ${
                  row.quantity > 0 ? 'text-fg' : 'text-fg-secondary'
                }`}
              >
                {name}
              </button>

              {/* Full set name where there is room; the code once the row gets tight. */}
              {setCode ? null : (
                <span className="checklist-set text-xs text-fg-muted hidden sm:inline truncate">
                  <span className="hidden lg:inline">{row.card.set_name || row.card.set?.toUpperCase()}</span>
                  <span className="lg:hidden">{row.card.set}</span>
                </span>
              )}
              <span
                className={`shrink-0 w-8 text-right text-xs font-semibold tabular-nums ${
                  row.quantity > 0 ? 'text-fg ' : 'text-fg-secondary'
                }`}
              >
                {row.quantity}
              </span>
              {/* A bordered control rather than a bare glyph: as a faint outline it read as
                  decoration and people did not realise the row could be ticked at all. */}
              <button
                type="button"
                onClick={() => handleToggle(row)}
                disabled={pending === row.key}
                aria-pressed={row.wishlist}
                title={t('collection.wishlist')}
                aria-label={`${t('collection.wishlist')}: ${name}`}
                className={`shrink-0 w-8 h-8 max-sm:size-11 flex items-center justify-center rounded-lg border transition-colors disabled:opacity-50 ${
                  row.wishlist
                    ? 'bg-select-soft border-select text-select '
                    : 'bg-surface-1 border-line-strong text-gilt hover:border-select'
                }`}
              >
                {row.wishlist ? (
                  <RibbonIcon className="text-sm" fill="currentColor" />
                ) : (
                  <RibbonOutlineIcon className="text-sm" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

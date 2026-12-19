import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuBookmark, LuCheck } from 'react-icons/lu';
import { CollectionEntry } from '../../types/Collection';
import { Card } from '../../types/Card';
import { incrementOwned, toggleWishlist } from '../../services/collectionService';
import { fetchSetCards } from '../../services/setChecklist';

interface CollectionChecklistViewProps {
  entries: CollectionEntry[];
  onSelectCard: (card: Card) => void;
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
export function CollectionChecklistView({ entries, onSelectCard }: CollectionChecklistViewProps) {
  const { t } = useTranslation();
  const [pending, setPending] = useState<string | null>(null);
  const [setCode, setSetCode] = useState('');
  const [setCards, setSetCards] = useState<{ code: string; cards: Card[] | null } | null>(null);

  const sets = useMemo(() => {
    const names = new Map<string, string>();
    for (const entry of entries) if (entry.set) names.set(entry.set, entry.card.set_name || entry.set.toUpperCase());
    return [...names.entries()].map(([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [entries]);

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

  const rows = useMemo<ChecklistRow[]>(() => {
    if (!setCode || !fetched) {
      const shown = setCode ? entries.filter((entry) => entry.set === setCode) : entries;
      return [...shown]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((entry) => ({ key: entry.id, card: entry.card, quantity: entry.quantity, wishlist: entry.wishlist }));
    }
    const owned = new Map(entries.map((entry) => [printingKey(entry.set, entry.card.collector_number), entry]));
    return fetched.map((card) => {
      const entry = owned.get(printingKey(card.set, card.collector_number));
      return {
        key: entry?.id ?? card.id,
        card: entry?.card ?? card,
        quantity: entry?.quantity ?? 0,
        wishlist: entry?.wishlist ?? false
      };
    });
  }, [entries, setCode, fetched]);

  const ownedInSet = rows.filter((row) => row.quantity > 0).length;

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
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <label className="flex items-center gap-2 text-sm text-fg-secondary">
          {t('collection.checklistSet')}
          <select
            value={setCode}
            onChange={(event) => setSetCode(event.target.value)}
            className="h-9 max-w-[18rem] rounded-lg border border-line-strong bg-surface-1 px-2 text-sm text-fg"
          >
            <option value="">{t('collection.checklistAllSets')}</option>
            {sets.map((set) => (
              <option key={set.code} value={set.code}>
                {set.name}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-fg-muted" aria-live="polite">
          {!setCode
            ? t('collection.checklistPickSet')
            : isLoading
              ? t('collection.checklistLoading')
              : fetched
                ? t('collection.checklistProgress', { owned: ownedInSet, total: rows.length })
                : t('collection.checklistOffline')}
        </p>
      </div>

      <ul className="rounded-xl border border-line divide-y divide-line overflow-hidden">
        {rows.map((row) => {
          const name = row.card.printed_name || row.card.name;
          return (
            <li key={row.key} className="flex items-center gap-2 px-2 py-1.5 hover:bg-surface-2 transition-colors">
              <button
                type="button"
                onClick={() => (row.quantity > 0 ? onSelectCard(row.card) : void incrementOwned(row.card))}
                aria-pressed={row.quantity > 0}
                title={row.quantity > 0 ? t('collection.owned') : t('collection.markOwned')}
                aria-label={`${t('collection.owned')} — ${name}`}
                className={`shrink-0 w-8 h-8 flex items-center justify-center rounded-lg border transition-colors ${
                  row.quantity > 0
                    ? 'bg-gilt border-gilt text-surface-1'
                    : 'bg-surface-1 border-line-strong text-transparent hover:border-gilt'
                }`}
              >
                <LuCheck className="text-sm" aria-hidden="true" />
              </button>

              {setCode ? (
                <span className="w-10 shrink-0 text-xs tabular-nums text-fg-muted">
                  {row.card.collector_number ? `#${row.card.collector_number}` : ''}
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => onSelectCard(row.card)}
                className={`flex-1 min-w-0 text-left text-sm font-medium truncate hover:text-accent ${
                  row.quantity > 0 ? 'text-fg' : 'text-fg-secondary'
                }`}
              >
                {name}
              </button>

              {/* Full set name where there is room; the code once the row gets tight. */}
              {setCode ? null : (
                <span className="shrink-0 text-xs text-fg-muted hidden sm:inline max-w-[160px] truncate">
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
                aria-label={`${t('collection.wishlist')} — ${name}`}
                className={`shrink-0 w-8 h-8 flex items-center justify-center rounded-lg border transition-colors disabled:opacity-50 ${
                  row.wishlist
                    ? 'bg-select-soft border-select text-select '
                    : 'bg-surface-1 border-line-strong text-gilt hover:border-select'
                }`}
              >
                <LuBookmark className="text-sm" fill={row.wishlist ? 'currentColor' : 'none'} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

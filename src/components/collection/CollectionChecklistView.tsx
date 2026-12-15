import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuBookmark, LuCheck } from 'react-icons/lu';
import { CollectionEntry } from '../../types/Collection';
import { Card } from '../../types/Card';
import { incrementOwned, toggleWishlist } from '../../services/collectionService';

interface CollectionChecklistViewProps {
  entries: CollectionEntry[];
  onSelectCard: (card: Card) => void;
}

/**
 * The densest view: one thin row per card, for working through a box and ticking things off, or
 * checking a want list against what is already here.
 *
 * The first mark says owned: ticked when there is a copy, and a click on an empty one adds the
 * first. It never unticks, because ownership is a count and unticking would destroy the number.
 * The wishlist is the bookmark at the end of the row; it used to be the first square, and read
 * as "owned".
 */
export function CollectionChecklistView({ entries, onSelectCard }: CollectionChecklistViewProps) {
  const { t } = useTranslation();
  const [pending, setPending] = useState<string | null>(null);

  const sorted = useMemo(() => [...entries].sort((a, b) => a.name.localeCompare(b.name)), [entries]);

  const handleToggle = async (entry: CollectionEntry) => {
    setPending(entry.id);
    try {
      await toggleWishlist(entry.card);
    } finally {
      setPending(null);
    }
  };

  return (
    <ul className="rounded-xl border border-line divide-y divide-line overflow-hidden">
      {sorted.map((entry) => (
        <li key={entry.id} className="flex items-center gap-2 px-2 py-1.5 hover:bg-surface-2 transition-colors">
          <button
            type="button"
            onClick={() => (entry.quantity > 0 ? onSelectCard(entry.card) : void incrementOwned(entry.card))}
            aria-pressed={entry.quantity > 0}
            title={entry.quantity > 0 ? t('collection.owned') : t('collection.markOwned')}
            aria-label={`${t('collection.owned')} — ${entry.card.printed_name || entry.name}`}
            className={`shrink-0 w-8 h-8 flex items-center justify-center rounded-lg border transition-colors ${
              entry.quantity > 0
                ? 'bg-gilt border-gilt text-surface-1'
                : 'bg-surface-1 border-line-strong text-transparent hover:border-gilt'
            }`}
          >
            <LuCheck className="text-sm" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onSelectCard(entry.card)}
            className="flex-1 min-w-0 text-left text-sm font-medium text-fg truncate hover:text-accent"
          >
            {entry.card.printed_name || entry.name}
          </button>

          {/* Full set name where there is room; the code once the row gets tight. */}
          <span className="shrink-0 text-xs text-fg-muted hidden sm:inline max-w-[160px] truncate">
            <span className="hidden lg:inline">{entry.card.set_name || entry.set?.toUpperCase()}</span>
            <span className="lg:hidden">{entry.set}</span>
          </span>
          <span
            className={`shrink-0 w-8 text-right text-xs font-semibold tabular-nums ${
              entry.quantity > 0 ? 'text-fg ' : 'text-fg-secondary'
            }`}
          >
            {entry.quantity}
          </span>
          {/* A bordered control rather than a bare glyph: as a faint outline it read as
              decoration and people did not realise the row could be ticked at all. */}
          <button
            type="button"
            onClick={() => handleToggle(entry)}
            disabled={pending === entry.id}
            aria-pressed={entry.wishlist}
            title={t('collection.wishlist')}
            aria-label={`${t('collection.wishlist')} — ${entry.card.printed_name || entry.name}`}
            className={`shrink-0 w-8 h-8 flex items-center justify-center rounded-lg border transition-colors disabled:opacity-50 ${
              entry.wishlist
                ? 'bg-select-soft border-select text-select '
                : 'bg-surface-1 border-line-strong text-gilt hover:border-select'
            }`}
          >
            <LuBookmark className="text-sm" fill={entry.wishlist ? 'currentColor' : 'none'} />
          </button>
        </li>
      ))}
    </ul>
  );
}

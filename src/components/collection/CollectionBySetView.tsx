import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronDown, LuLayers, LuSearch } from 'react-icons/lu';
import { fetchSetSizes } from '../../services/latestSet';
import { useDeckStore } from '../../store/useDeckStore';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import { formatNumber } from '../../utils/numberFormat';
import { CollectionEntry } from '../../types/Collection';
import { Card } from '../../types/Card';

interface CollectionBySetViewProps {
  entries: CollectionEntry[];
  onSelectCard: (card: Card) => void;
}

/**
 * One ruled entry per edition, the way a physical collection is filed, with a gilt rule for how
 * much of the set is here and the most complete sets first.
 *
 * Each set says how much of it is owned ("12 of 280 · 4%", by printing) once Scryfall's list of
 * sets has answered: one request for every set. Offline, or for a set it does not list, the
 * count keeps no denominator rather than a guessed one.
 */
export function CollectionBySetView({ entries, onSelectCard }: CollectionBySetViewProps) {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [setSizes, setSetSizes] = useState<ReadonlyMap<string, number> | null>(null);
  const setPendingSearch = useDeckStore((state) => state.setPendingSearch);

  useEffect(() => {
    let cancelled = false;
    void fetchSetSizes().then((found) => {
      if (!cancelled) setSetSizes(found);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const showMissing = (code: string) => {
    setPendingSearch({ query: `e:${code}`, missingOnly: true });
    emitAppEvent(APP_EVENTS.navigateTab, 'search');
  };

  const groups = useMemo(() => {
    const bySet = new Map<string, { name: string; items: CollectionEntry[] }>();
    for (const entry of entries) {
      const code = entry.set || '—';
      const existing = bySet.get(code);
      if (existing) existing.items.push(entry);
      else bySet.set(code, { name: entry.card.set_name || code.toUpperCase(), items: [entry] });
    }

    return [...bySet.entries()]
      .map(([code, group]) => ({
        code,
        name: group.name,
        // Copies owned, not rows: two rows of one card each is two cards.
        owned: group.items.reduce((sum, item) => sum + Math.max(0, item.quantity), 0),
        // Printings owned, the measure of how complete the set is.
        printings: new Set(group.items.filter((item) => item.quantity > 0).map((item) => item.card.collector_number))
          .size,
        // Within a set, collector number is the filing order; it is a string, so compare numerically.
        items: [...group.items].sort(
          (a, b) =>
            Number(a.card.collector_number ?? 0) - Number(b.card.collector_number ?? 0) || a.name.localeCompare(b.name)
        )
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [entries]);

  // Most complete first once the sets' sizes are known: the sets nearly finished are the ones
  // to work on. Until then, and offline, by name.
  const ordered = useMemo(() => {
    if (!setSizes) return groups;
    const shareOf = (group: (typeof groups)[number]) => {
      const size = setSizes.get(group.code);
      return size ? group.printings / size : -1;
    };
    return [...groups].sort((a, b) => shareOf(b) - shareOf(a) || a.name.localeCompare(b.name));
  }, [groups, setSizes]);

  const toggle = (code: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });

  return (
    <div className="flex flex-col">
      {ordered.map((group) => {
        const isOpen = !collapsed.has(group.code);
        const size = setSizes?.get(group.code);
        const share = size ? Math.min(1, group.printings / size) : null;
        return (
          <section key={group.code} className="set-entry">
            <button type="button" onClick={() => toggle(group.code)} aria-expanded={isOpen} className="set-entry-head">
              <LuLayers className="text-accent text-xs shrink-0" />
              <span className="font-book text-[length:calc(16px*var(--text-k,1))] text-fg truncate">{group.name}</span>
              <span className="font-display text-xs text-fg-muted shrink-0">{group.code}</span>
              <span className="ml-auto text-xs font-semibold text-fg-muted tabular-nums shrink-0">
                {size && share !== null
                  ? t('collection.setCompletion', {
                      owned: group.printings,
                      total: size,
                      percent: formatNumber(share * 100)
                    })
                  : t('collection.ownedCount', { count: group.owned })}
              </span>
              <LuChevronDown
                className={`text-xs text-fg-muted transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {share !== null ? (
              <div className="set-completion" aria-hidden="true">
                <span style={{ width: `${share * 100}%` }} />
              </div>
            ) : null}
            {isOpen && size && group.printings < size ? (
              <button type="button" className="set-missing-link" onClick={() => showMissing(group.code)}>
                <LuSearch aria-hidden="true" />
                {t('collection.setShowMissing', { count: size - group.printings })}
              </button>
            ) : null}
            {isOpen ? (
              <ul className="divide-y divide-line">
                {group.items.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => onSelectCard(entry.card)}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-surface-2 transition-colors"
                    >
                      <span className="w-10 shrink-0 text-xs tabular-nums text-fg-muted">
                        {entry.card.collector_number ? `#${entry.card.collector_number}` : ''}
                      </span>
                      <span className="flex-1 min-w-0 truncate text-sm text-fg">
                        {entry.card.printed_name || entry.name}
                      </span>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-fg-secondary">
                        {entry.quantity}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

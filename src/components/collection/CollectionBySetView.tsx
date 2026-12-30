import { localizedCardName } from '../../utils/cardFaces';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronDown } from 'react-icons/lu';
import { SearchIcon } from '../icons';
import { fetchSetSizes } from '../../services/latestSet';
import { useDeckStore } from '../../store/useDeckStore';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import { formatNumber } from '../../utils/numberFormat';
import { CollectionEntry } from '../../types/Collection';
import { Card } from '../../types/Card';
import { byCollectorNumber } from '../../utils/collectorNumber';
import { artView, cardArtCrop } from '../../utils/deckCover';

interface CollectionBySetViewProps {
  entries: CollectionEntry[];
  onSelectCard: (card: Card) => void;
}

const priceOf = (entry: CollectionEntry) => Number(entry.card.prices?.usd ?? entry.fallbackPrices?.usd ?? 0);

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
  const [openSets, setOpenSets] = useState<Set<string>>(new Set());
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
      const code = entry.set || '?';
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
        // The edition's picture: its dearest card here.
        face: group.items.reduce((best, item) => (priceOf(item) > priceOf(best) ? item : best)).card,
        items: [...group.items].sort((a, b) => byCollectorNumber(a.card, b.card) || a.name.localeCompare(b.name))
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
    setOpenSets((current) => {
      const next = new Set(current);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });

  return (
    <div className="set-shelf">
      {ordered.map((group) => {
        const isOpen = openSets.has(group.code);
        const size = setSizes?.get(group.code);
        const share = size ? Math.min(1, group.printings / size) : null;
        return (
          <section key={group.code} className="set-entry" data-open={isOpen || undefined}>
            <button type="button" onClick={() => toggle(group.code)} aria-expanded={isOpen} className="set-entry-head">
              <span className="set-entry-art" aria-hidden="true">
                {cardArtCrop(group.face) ? (
                  <img src={cardArtCrop(group.face)} alt="" loading="lazy" style={artView(group.face)} />
                ) : null}
              </span>
              <span className="set-entry-text">
                <span className="set-entry-name">{group.name}</span>
                <span className="set-entry-count">
                  <span className="set-entry-code">{group.code}</span>
                  {size && share !== null
                    ? t('collection.setCompletion', {
                        owned: group.printings,
                        total: size,
                        percent: formatNumber(share * 100)
                      })
                    : t('collection.ownedCount', { count: group.owned })}
                </span>
                {share !== null ? (
                  <span className="set-completion" aria-hidden="true">
                    <span style={{ width: `${share * 100}%` }} />
                  </span>
                ) : null}
              </span>
              <LuChevronDown
                aria-hidden="true"
                className={`text-sm text-fg-muted transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {isOpen && size && group.printings < size ? (
              <button type="button" className="set-missing-link" onClick={() => showMissing(group.code)}>
                <SearchIcon aria-hidden="true" />
                {t('collection.setShowMissing', { count: size - group.printings })}
              </button>
            ) : null}
            {isOpen ? (
              <ul className="collection-rows">
                {group.items.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => onSelectCard(entry.card)}
                      className="collection-row w-full text-left"
                    >
                      <span className="w-10 shrink-0 text-xs tabular-nums text-fg-muted">
                        {entry.card.collector_number ? `#${entry.card.collector_number}` : ''}
                      </span>
                      <span className="flex-1 min-w-0 truncate text-sm text-fg">{localizedCardName(entry.card)}</span>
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

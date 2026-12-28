import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import { resolveCollectionCsvRows } from '../../services/collectionCsv';
import { CollectionEntry } from '../../types/Collection';
import { formatCurrency } from '../../utils/collectionMath';
import { parseQuickAdd } from '../../utils/quickAddParse';
import { useCollectionSettings } from '../../store/useCollectionSettings';
import { ArtRow } from '../card/ArtRow';

const TYPING_PAUSE_MS = 450;
const NO_ENTRIES: CollectionEntry[] = [];

/** What the typed codes will add, seen before the press: a digit off is another card. */
export function QuickAddPreview({ text }: { readonly text: string }) {
  const { t } = useTranslation();
  const [found, setFound] = useState<{ text: string; entries: CollectionEntry[]; missing: string[] } | null>(null);
  const currency = useCollectionSettings((state) => state.currency);
  const owned = useLiveQuery(() => db.collection.toArray(), []);
  const copies = useMemo(() => new Map(owned?.map((entry) => [entry.id, entry.quantity])), [owned]);
  const hasRows = useMemo(() => parseQuickAdd(text).rows.length > 0, [text]);

  useEffect(() => {
    let active = true;
    const { rows } = parseQuickAdd(text);
    if (rows.length === 0) return undefined;
    const timer = window.setTimeout(() => {
      resolveCollectionCsvRows(rows).then(
        ({ entries, missing, unreached }) =>
          // Scryfall out of reach says nothing about the code: the press itself reports that.
          active && setFound({ text, entries, missing: unreached > 0 ? [] : missing }),
        () => active && setFound({ text, entries: [], missing: [] })
      );
    }, TYPING_PAUSE_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [text]);

  const isCurrent = found?.text === text;
  if (!hasRows || (isCurrent && found.entries.length + found.missing.length === 0)) return null;
  const entries = isCurrent ? found.entries : NO_ENTRIES;

  return (
    <div className="quick-add-preview" aria-live="polite">
      <p className="text-sm font-medium text-fg-secondary">
        {isCurrent ? t('collection.quickAddPreview') : t('collection.quickAddLooking')}
      </p>
      <ul className="value-rows">
        {entries.map((entry) => {
          const price = parseFloat((currency === 'eur' ? entry.card.prices?.eur : entry.card.prices?.usd) ?? '');
          return (
            <ArtRow
              key={entry.id}
              card={entry.card}
              lead={<b className="compare-count">{entry.quantity}</b>}
              note={entry.card.set_name}
              end={
                price || copies.get(entry.id) ? (
                  <>
                    {copies.get(entry.id) ? (
                      <span className="font-normal text-fg-secondary">
                        {t('collection.quickAddOwned', { count: copies.get(entry.id) })}
                      </span>
                    ) : null}
                    {price ? formatCurrency(price, currency) : null}
                  </>
                ) : undefined
              }
            />
          );
        })}
        {isCurrent
          ? found.missing.map((code) => (
              <li key={code} className="quick-add-missing">
                <b>{code}</b> {t('collection.quickAddNoMatch')}
              </li>
            ))
          : null}
      </ul>
    </div>
  );
}

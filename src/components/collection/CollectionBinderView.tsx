import { localizedCardName } from '../../utils/cardFaces';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { transitionTo } from '../../utils/travel';
import { CollectionEntry } from '../../types/Collection';
import { Card } from '../../types/Card';
import { byCollectorNumber } from '../../utils/collectorNumber';

interface CollectionBinderViewProps {
  entries: CollectionEntry[];
  onSelectCard: (card: Card) => void;
  layout: BinderLayout;
}

/**
 * Pocket layouts a real binder page comes in. 3×3 is the standard sheet; 2×2 exists for
 * oversized sleeves and is useful when the screen is narrow.
 */
const LAYOUTS = {
  '3x3': { columns: 3, slots: 9 },
  '2x2': { columns: 2, slots: 4 }
} as const;

export type BinderLayout = keyof typeof LAYOUTS;

/**
 * The widest a pocket gets: a Magic card is 63×88mm, and at the CSS reference 96dpi that is
 * 63 × 96 / 25.4 ≈ 238px, so the card in it is drawn at its real size, plus 5px round it. A
 * smaller window shrinks the pockets until whole leaves fit, down to a card still told by its art.
 */
const MAX_POCKET_PX = Math.round((63 * 96) / 25.4) + 2 * 5;
const MIN_POCKET_PX = 96;
/** An open binder shows two leaves, where each gets enough width for its pockets. */
const TWO_LEAVES_FROM_PX = 900;
/** The leaf's margin and frame on both sides, and the wider margin at the rings (components.css). */
const LEAF_CHROME_PX = 2 * (16 + 1);
const RING_MARGIN_PX = 24;
/** Under the pockets: the leaf's number, the row that turns it and the page's own margin. */
const BELOW_POCKETS_PX = 112;

const artOf = (card: Card): string | undefined =>
  card.image_uris?.normal ?? card.image_uris?.art_crop ?? card.card_faces?.[0]?.image_uris?.normal;

/**
 * The collection as a ring binder: parchment leaves of 3×3 pockets, each card sleeved in its
 * pocket, filed by set and collector number. Turning moves the leaves in from the side turned to.
 *
 * Two rules come from the physical object rather than from convenience. Every page always draws
 * **nine slots**, even the last one — an empty pocket is information, and reflowing would break
 * "page 3, second row" as a way to find a card. And the order is set then collector number,
 * because that is how a binder gets filled.
 */
export function CollectionBinderView({ entries, onSelectCard, layout }: CollectionBinderViewProps) {
  const { columns, slots: slotsPerPage } = LAYOUTS[layout];
  const sheetRef = useRef<HTMLDivElement>(null);
  const [pagesPerSpread, setPagesPerSpread] = useState(1);
  const [pocketWidth, setPocketWidth] = useState(MAX_POCKET_PX);
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(0);
  // Which way the last turn went, so the new leaves come in from that side.

  const ordered = useMemo(
    () =>
      [...entries].sort(
        (a, b) =>
          (a.set || '').localeCompare(b.set || '') || byCollectorNumber(a.card, b.card) || a.name.localeCompare(b.name)
      ),
    [entries]
  );

  useLayoutEffect(() => {
    const element = sheetRef.current;
    if (!element) return;
    const measure = () => {
      const pages = element.clientWidth >= TWO_LEAVES_FROM_PX ? 2 : 1;
      const top = element.getBoundingClientRect().top + window.scrollY;
      const height = window.innerHeight - top - LEAF_CHROME_PX - BELOW_POCKETS_PX;
      const byHeight = ((height / (slotsPerPage / columns)) * 5) / 7;
      const byWidth = (element.clientWidth / pages - RING_MARGIN_PX - LEAF_CHROME_PX) / columns;
      setPagesPerSpread(pages);
      setPocketWidth(Math.floor(Math.max(MIN_POCKET_PX, Math.min(byHeight, byWidth, MAX_POCKET_PX))));
    };
    measure();
    // The window too: the element's own size does not tell when only the height changes.
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [columns, slotsPerPage]);

  const pageCount = Math.max(1, Math.ceil(ordered.length / slotsPerPage));
  const spreadCount = Math.max(1, Math.ceil(pageCount / pagesPerSpread));
  const spread = Math.floor(page / pagesPerSpread);

  // Filtering shrinks the binder under the reader's feet; clamp rather than show a blank page.
  useEffect(() => {
    setPage((current) => Math.min(current, pageCount - 1));
  }, [pageCount]);

  /** The pages visible together, each still a full sheet of pockets. */
  const visiblePages = useMemo(() => {
    const first = spread * pagesPerSpread;
    return Array.from({ length: pagesPerSpread }, (_, offset) => {
      const start = (first + offset) * slotsPerPage;
      return {
        number: first + offset + 1,
        slots: Array.from({ length: slotsPerPage }, (_, index) => ordered[start + index])
      };
    });
  }, [ordered, spread, pagesPerSpread, slotsPerPage]);

  // The spreads on either side, so a leaf turns with its cards already on it.
  useEffect(() => {
    const perSpread = pagesPerSpread * slotsPerPage;
    const at = spread * perSpread;
    for (const { card } of [
      ...ordered.slice(Math.max(0, at - perSpread), at),
      ...ordered.slice(at + perSpread, at + 2 * perSpread)
    ]) {
      const art = artOf(card);
      if (art) new Image().src = art;
    }
  }, [ordered, spread, pagesPerSpread, slotsPerPage]);

  /**
   * The page numbers on screen, as a sentence: "1", "1 and 2". The counter
   * used to report spreads ("spread 2 of 5"), a unit that exists nowhere in the binder and
   * changes meaning when the window resizes; the page numbers are what the sheets are
   * actually labelled with. `Intl.ListFormat` supplies each language's own conjunction,
   * so the joining word never has to live in the translation files.
   */
  const visibleNumbers = visiblePages.map(({ number }) => number).filter((number) => number <= pageCount);
  const visiblePageLabel = new Intl.ListFormat(i18n.language || 'en', { style: 'long', type: 'conjunction' }).format(
    visibleNumbers.map(String)
  );

  return (
    <div ref={sheetRef} className="flex flex-col gap-3">
      <div key={spread} className="binder-spread flex justify-center">
        {visiblePages.map((binderPage) => (
          <div key={binderPage.number} className="binder-leaf">
            <div
              data-binder-page
              className="binder-pockets"
              style={{ gridTemplateColumns: `repeat(${columns}, ${pocketWidth}px)` }}
            >
              {binderPage.slots.map((entry, index) =>
                entry ? (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onSelectCard(entry.card)}
                    className="binder-pocket"
                    aria-label={`${localizedCardName(entry.card)}, ${entry.quantity}x`}
                  >
                    {artOf(entry.card) ? (
                      <img src={artOf(entry.card)} alt="" decoding="sync" className="binder-pocket-card" />
                    ) : (
                      <span className="binder-pocket-card flex items-center justify-center p-2 text-xs font-semibold text-center text-fg-secondary">
                        {localizedCardName(entry.card)}
                      </span>
                    )}
                    {entry.quantity > 1 ? <span className="binder-pocket-count">{entry.quantity}</span> : null}
                  </button>
                ) : (
                  // An empty pocket, drawn on purpose: it shows the gap in the page.
                  <div key={`empty-${index}`} aria-hidden="true" className="binder-pocket binder-pocket-empty" />
                )
              )}
            </div>
            {/* A leaf past the last one closes the spread and has no number. */}
            <span className="binder-leaf-number">
              {binderPage.number > pageCount ? '\u00a0' : t('collection.binderSheet', { page: binderPage.number })}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            transitionTo('leaf-previous', () => setPage((current) => Math.max(0, current - pagesPerSpread)));
          }}
          disabled={spread === 0}
          aria-label={t('collection.binderPrevious', { count: pagesPerSpread })}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-line text-fg-secondary disabled:opacity-40 hover:bg-surface-2 transition-colors"
        >
          <LuChevronLeft className="text-xs" />
        </button>
        <span className="text-xs font-semibold text-fg-secondary tabular-nums">
          {t('collection.binderPages', {
            count: visibleNumbers.length,
            pages: visiblePageLabel,
            total: pageCount
          })}
        </span>
        <button
          type="button"
          onClick={() => {
            transitionTo('leaf-next', () =>
              setPage((current) => Math.min((spreadCount - 1) * pagesPerSpread, current + pagesPerSpread))
            );
          }}
          disabled={spread >= spreadCount - 1}
          aria-label={t('collection.binderNext', { count: pagesPerSpread })}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-line text-fg-secondary disabled:opacity-40 hover:bg-surface-2 transition-colors"
        >
          <LuChevronRight className="text-xs" />
        </button>
      </div>
    </div>
  );
}

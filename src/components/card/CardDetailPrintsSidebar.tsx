import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { formatPrice } from '../../utils/numberFormat';

interface CardDetailPrintsSidebarProps {
  isLoading: boolean;
  prints: Card[];
  currentCard: Card;
  onHoverImageUrl: (url: string | null) => void;
  onSelectPrint: (print: Card) => void;
  getCardFaceImageUrl: (print: Card) => string;
}

export function CardDetailPrintsSidebar({
  isLoading,
  prints,
  currentCard,
  onHoverImageUrl,
  onSelectPrint,
  getCardFaceImageUrl
}: CardDetailPrintsSidebarProps) {
  const { t, i18n } = useTranslation();

  const listRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);
  const selectedPrintId = currentCard.selectedPrintId || currentCard.id;

  /**
   * Keeps the chosen edition centred in the strip. Picking one re-renders this list, which
   * drops the scroll position back to the start — so with many printings the edition you
   * just chose scrolls out of sight.
   *
   * Scrolls the container directly instead of `scrollIntoView`, which would also scroll
   * the modal body and jump the card image around.
   */
  useEffect(() => {
    const list = listRef.current;
    const selected = selectedRef.current;
    if (!list || !selected) return;

    // Measured from bounding rects, not offsetTop: the list is not a positioned ancestor,
    // so offsetTop is relative to some element further up and the arithmetic silently
    // centres on the wrong origin.
    const listBox = list.getBoundingClientRect();
    const selectedBox = selected.getBoundingClientRect();

    // The strip is a column on desktop and a row on phones; centre on whichever axis
    // actually overflows.
    if (list.scrollHeight > list.clientHeight) {
      list.scrollTop += selectedBox.top - listBox.top - (list.clientHeight - selectedBox.height) / 2;
    } else if (list.scrollWidth > list.clientWidth) {
      list.scrollLeft += selectedBox.left - listBox.left - (list.clientWidth - selectedBox.width) / 2;
    }
  }, [selectedPrintId, prints]);

  if (isLoading) {
    return (
      <div className="card-detail-prints animate-pulse select-none" aria-label={t('cardDetails.loadingEditions')}>
        <div className="card-detail-prints-list">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card-detail-print rounded-md px-2.5 py-2 space-y-1.5">
              <span className="block h-3 w-20 rounded bg-surface-3" />
              <span className="block h-2.5 w-32 rounded bg-surface-2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (prints.length <= 1) return null;

  // One line per printing (set and number), its price from the English printing, and its
  // languages as small chips: a line per language made the Adult Gold Dragon 27 lines long.
  // The chosen printing takes the selection's sea green, its language chip too.
  const groups: Card[][] = [];
  const byKey = new Map<string, Card[]>();
  for (const print of prints) {
    const key = `${print.set}#${print.collector_number}`;
    const group = byKey.get(key);
    if (group) group.push(print);
    else {
      const fresh = [print];
      byKey.set(key, fresh);
      groups.push(fresh);
    }
  }
  const shownOf = (group: Card[]) =>
    group.find((print) => print.lang === currentCard.lang) ??
    group.find((print) => print.lang === i18n.language) ??
    group.find((print) => print.lang === 'en') ??
    group[0];

  // Where the list sits follows the sheet's width (`.card-detail-prints` in layout.css): last, as a
  // strip, on a phone, so the card's name is not below the fold; under the art from md; a column
  // beside it from xl.
  return (
    <section className="card-detail-prints select-none animate-fadeIn" aria-label={t('cardDetails.cardEditions')}>
      <p className="px-2.5 pb-1 text-xs text-fg-muted">
        {t('cardDetails.printingsCount', { count: groups.length, languages: prints.length })}
      </p>
      <div ref={listRef} className="card-detail-prints-list custom-scrollbar">
        {groups.map((group) => {
          const shown = shownOf(group);
          const isSelected = group.some((print) => print.id === selectedPrintId);
          const english = group.find((print) => print.lang === 'en');
          const price = english?.prices?.usd ?? shown.prices?.usd;
          const priceValue = price ? Number(price) : NaN;
          return (
            <div
              key={`${shown.set}#${shown.collector_number}`}
              className={`card-detail-print rounded-md border px-2.5 py-1.5 transition-colors ${
                isSelected ? 'border-select bg-select-soft' : 'border-transparent hover:bg-surface-2'
              }`}
            >
              <button
                type="button"
                ref={isSelected ? selectedRef : undefined}
                onMouseEnter={() => onHoverImageUrl(getCardFaceImageUrl(shown))}
                onMouseLeave={() => onHoverImageUrl(null)}
                onClick={() => onSelectPrint(shown)}
                title={`${shown.set_name} · ${shown.set?.toUpperCase()} #${shown.collector_number || ''}`}
                aria-pressed={isSelected}
                className="w-full grid grid-cols-[1fr_auto] items-baseline gap-x-2 text-left cursor-pointer"
              >
                <span className="font-display text-sm tracking-[0.04em] text-fg truncate">
                  {shown.set} #{shown.collector_number || ''}
                </span>
                {/* In the reader's number format, as every other price in the app. */}
                {Number.isFinite(priceValue) ? (
                  <span className="text-sm text-gilt tabular-nums">{formatPrice(priceValue, 'usd')}</span>
                ) : (
                  <span />
                )}
                <span className="col-span-2 truncate text-xs text-fg-muted">{shown.set_name}</span>
              </button>
              {group.length > 1 ? (
                <div className="print-languages" role="group" aria-label={t('cardDetails.printLanguages')}>
                  {group.map((print) => (
                    <button
                      key={print.id}
                      type="button"
                      aria-pressed={print.id === selectedPrintId}
                      className="print-language"
                      onMouseEnter={() => onHoverImageUrl(getCardFaceImageUrl(print))}
                      onMouseLeave={() => onHoverImageUrl(null)}
                      onClick={() => onSelectPrint(print)}
                    >
                      {(print.lang ?? 'en').toUpperCase()}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

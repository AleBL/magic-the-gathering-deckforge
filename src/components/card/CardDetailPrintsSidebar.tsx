import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';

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
  const { t } = useTranslation();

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
      <div
        className="flex flex-row md:flex-col gap-1 max-w-full md:w-56 max-h-24 md:max-h-[560px] py-0.5 shrink-0 animate-pulse select-none"
        aria-label={t('cardDetails.loadingEditions')}
      >
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="shrink-0 w-44 md:w-auto rounded-md px-2.5 py-2 space-y-1.5">
            <span className="block h-3 w-20 rounded bg-surface-3" />
            <span className="block h-2.5 w-32 rounded bg-surface-2" />
          </div>
        ))}
      </div>
    );
  }

  if (prints.length <= 1) return null;

  // Each edition as a line in the book's index: set code and number, its price in gilt, the
  // set's name under them. The chosen one takes the selection's sea green.
  return (
    <div
      ref={listRef}
      className="flex flex-row md:flex-col gap-1 md:gap-0.5 overflow-x-auto md:overflow-y-auto max-w-full md:w-56 max-h-24 md:max-h-[560px] md:pr-2.5 md:border-r md:border-line pb-1 md:pb-0 py-0.5 select-none shrink-0 animate-fadeIn custom-scrollbar"
      aria-label={t('cardDetails.cardEditions')}
    >
      {prints.map((printCard) => {
        const isSelected = selectedPrintId === printCard.id;
        const lang = printCard.lang && printCard.lang !== 'en' ? ` · ${printCard.lang}` : '';

        return (
          <button
            type="button"
            key={printCard.id}
            ref={isSelected ? selectedRef : undefined}
            onMouseEnter={() => onHoverImageUrl(getCardFaceImageUrl(printCard))}
            onMouseLeave={() => onHoverImageUrl(null)}
            onClick={() => onSelectPrint(printCard)}
            title={`${printCard.set_name} · ${printCard.set?.toUpperCase()} #${printCard.collector_number || ''}${printCard.lang ? ` · ${printCard.lang.toUpperCase()}` : ''}`}
            aria-pressed={isSelected}
            className={`shrink-0 w-44 md:w-full grid grid-cols-[1fr_auto] items-baseline gap-x-2 rounded-md border px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
              isSelected ? 'border-select bg-select-soft' : 'border-transparent hover:bg-surface-2'
            }`}
          >
            <span className="font-display text-sm tracking-[0.04em] text-fg truncate">
              {printCard.set} #{printCard.collector_number || ''}
              {lang}
            </span>
            {printCard.prices?.usd ? (
              <span className="text-sm text-gilt tabular-nums">${printCard.prices.usd}</span>
            ) : (
              <span />
            )}
            <span className="col-span-2 truncate text-xs text-fg-muted">{printCard.set_name}</span>
          </button>
        );
      })}
    </div>
  );
}

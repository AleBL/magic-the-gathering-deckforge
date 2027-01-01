import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../types/Card';
import { getCardImageUrl } from '../../utils/cardImage';
import { artView, cardArtCrop } from '../../utils/deckCover';
import { formatPrice } from '../../utils/numberFormat';
import { printingKey } from '../../utils/printingKey';

const langOf = (print: Card) => print.lang ?? 'en';

/** Scryfall's codes that are not the browser's; Phyrexian, on a few printings, has none. */
const BROWSER_CODES: Record<string, string> = { zhs: 'zh-Hans', zht: 'zh-Hant' };

function languageName(code: string, locale: string): string {
  if (code === 'ph') return 'Phyrexian';
  const name = new Intl.DisplayNames(locale, { type: 'language' }).of(BROWSER_CODES[code] ?? code) ?? code;
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}

interface CardDetailPrintsSidebarProps {
  isLoading: boolean;
  prints: Card[];
  currentCard: Card;
  onHoverImageUrl: (url: string | null) => void;
  onSelectPrint: (print: Card) => void;
}

export function CardDetailPrintsSidebar({
  isLoading,
  prints,
  currentCard,
  onHoverImageUrl,
  onSelectPrint
}: CardDetailPrintsSidebarProps) {
  const { t, i18n } = useTranslation();
  const [chosenLanguage, setChosenLanguage] = useState(langOf(currentCard));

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

  // One line per printing (set and number), its price from the English printing, and one language
  // for the whole list: a line per language made the Adult Gold Dragon 27 lines long.
  const groups: Card[][] = [];
  const byKey = new Map<string, Card[]>();
  for (const print of prints) {
    const key = printingKey(print.set, print.collector_number);
    const group = byKey.get(key);
    if (group) group.push(print);
    else {
      const fresh = [print];
      byKey.set(key, fresh);
      groups.push(fresh);
    }
  }
  const inLanguage = (group: Card[], code: string) => group.find((print) => langOf(print) === code);
  const languages = [...new Set(prints.map(langOf))];
  // Offline or from the cache the card's own language may not be among its printings.
  const language = [chosenLanguage, 'en'].find((code) => languages.includes(code)) ?? languages[0];
  const listed = groups.filter((group) => inLanguage(group, language));
  const priceOf = (group: Card[]) =>
    Number(inLanguage(group, 'en')?.prices?.usd ?? inLanguage(group, language)?.prices?.usd);
  const lowest = Math.min(...listed.map(priceOf).filter((price) => price > 0));

  // The open printing follows the language where it exists in it.
  const changeLanguage = (code: string) => {
    setChosenLanguage(code);
    const open = groups.find((group) => group.some((print) => print.id === selectedPrintId));
    const sameInLanguage = open && inLanguage(open, code);
    if (sameInLanguage && sameInLanguage.id !== selectedPrintId) onSelectPrint(sameInLanguage);
  };

  // Where the list sits follows the sheet's width (`.card-detail-prints` in layout.css): last, as a
  // strip, on a phone, so the card's name is not below the fold; under the art from md; a column
  // beside it from xl.
  return (
    <section className="card-detail-prints select-none animate-fadeIn" aria-label={t('cardDetails.cardEditions')}>
      <p className="px-2.5 pb-1 text-xs text-fg-muted">
        {prints.length > groups.length
          ? t('cardDetails.printingsCount', { count: groups.length, languages: prints.length })
          : t('cardDetails.printingsOnly', { count: groups.length })}
      </p>
      {languages.length > 1 ? (
        <label className="print-language-pick">
          <span className="pl-2.5">{t('cardDetails.printLanguage')}</span>
          <select value={language} onChange={(event) => changeLanguage(event.target.value)}>
            {languages.map((code) => (
              <option key={code} value={code}>
                {`${languageName(code, i18n.language)} (${groups.filter((group) => inLanguage(group, code)).length})`}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div ref={listRef} className="card-detail-prints-list custom-scrollbar">
        {listed.map((group) => {
          const shown = inLanguage(group, language) ?? group[0];
          const isSelected = shown.id === selectedPrintId;
          const priceValue = priceOf(group);
          return (
            <div
              key={printingKey(shown.set, shown.collector_number)}
              className={`card-detail-print rounded-md border px-2.5 py-1.5 transition-colors ${
                isSelected ? 'border-select bg-select-soft' : 'border-transparent hover:bg-surface-2'
              }`}
            >
              <button
                type="button"
                ref={isSelected ? selectedRef : undefined}
                onMouseEnter={() => onHoverImageUrl(getCardImageUrl(shown))}
                onMouseLeave={() => onHoverImageUrl(null)}
                onClick={() => onSelectPrint(shown)}
                title={`${shown.set_name} · ${shown.set?.toUpperCase()} #${shown.collector_number || ''}`}
                aria-pressed={isSelected}
                className="print-row"
              >
                <span className="print-art" aria-hidden="true">
                  {cardArtCrop(shown) ? (
                    <img src={cardArtCrop(shown)} alt="" loading="lazy" style={artView(shown)} />
                  ) : null}
                </span>
                <span className="col-span-2 line-clamp-2 font-book text-sm leading-tight font-semibold text-fg">
                  {shown.set_name}
                </span>
                <span className="truncate text-xs text-fg-muted">
                  {shown.set?.toUpperCase()} #{shown.collector_number || ''}
                </span>
                {/* In the reader's number format, as every other price in the app. */}
                {priceValue > 0 ? (
                  <span className="text-sm text-gilt tabular-nums">{formatPrice(priceValue, 'usd')}</span>
                ) : null}
                {priceValue === lowest && listed.length > 1 ? (
                  <span className="print-cheapest">{t('cardDetails.cheapest')}</span>
                ) : null}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

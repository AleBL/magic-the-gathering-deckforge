import { ReactNode, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { ScalesIcon } from '../icons';
import { Card } from '../../types/Card';
import { Deck } from '../../types/Deck';
import { DeckZone } from '../../types/enums';
import { compareDecks, DeckComparison } from '../../utils/deckCompare';
import { coverStyle, deckCloth, resolveDeckCoverArt } from '../../utils/deckCover';
import { computeDeckStatistics, DeckStatistics } from '../../utils/deckStatistics';
import { deckColorIdentity } from '../../utils/deckSuggestions';
import { formatNumber, formatPrice } from '../../utils/numberFormat';
import { ArtRow } from '../card/ArtRow';
import { ColorPips } from './ColorPips';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';

interface DeckCompareModalProps {
  /** The deck the comparison was opened from; null keeps the modal closed. */
  baseDeck: Deck | null;
  decks: Deck[];
  onClose: () => void;
}

const mainOf = (deck: Deck) => deck.cards.filter((card) => (card.zone ?? DeckZone.MAIN) === DeckZone.MAIN);

function CompareCover({ deck, children }: { readonly deck: Deck; readonly children?: ReactNode }) {
  const art = resolveDeckCoverArt(deck);
  return (
    <div className="compare-cover" data-cloth={deckCloth(deck.cards)}>
      {art ? <img src={art} alt="" style={coverStyle(deck)} /> : null}
      <div className="compare-cover-name">
        <ColorPips colors={deckColorIdentity(deck.cards)} />
        {children ?? <span className="compare-deck-name">{deck.name}</span>}
      </div>
    </div>
  );
}

/** How a deck's figure measures against the other's, growing out from the middle. */
function FactBar({ share, isMore }: { readonly share: number; readonly isMore: boolean }) {
  return (
    <span className="fact-bar" data-more={isMore || undefined} aria-hidden="true">
      <span style={{ width: `${share * 100}%` }} />
    </span>
  );
}

/** Both decks' figures facing each other, the measure between them. */
function CompareFacts({ left, right }: { readonly left: Deck; readonly right: Deck }) {
  const { t } = useTranslation();
  const [a, b] = useMemo(
    () => [computeDeckStatistics(mainOf(left)), computeDeckStatistics(mainOf(right))] as const,
    [left, right]
  );
  const facts: [string, (stats: DeckStatistics) => string, (stats: DeckStatistics) => number][] = [
    ['cards', (stats) => String(stats.totalCards), (stats) => stats.totalCards],
    [
      'average',
      (stats) => formatNumber(Number(stats.averageConvertedManaCost), 2),
      (stats) => Number(stats.averageConvertedManaCost)
    ],
    ['lands', (stats) => String(stats.totalLands), (stats) => stats.totalLands],
    ['creatures', (stats) => String(stats.cardTypeCounts.creature ?? 0), (stats) => stats.cardTypeCounts.creature ?? 0],
    ['price', (stats) => formatPrice(stats.totalUsdPrice, 'usd'), (stats) => Number(stats.totalUsdPrice) || 0]
  ];
  return (
    <table className="compare-facts">
      <thead className="sr-only">
        <tr>
          <th>{left.name}</th>
          <td />
          <th>{right.name}</th>
        </tr>
      </thead>
      <tbody>
        {facts.map(([key, read, amount]) => (
          <tr key={key}>
            <td>
              <FactBar share={amount(a) / Math.max(amount(a), amount(b), 0.01)} isMore={amount(a) > amount(b)} />
              {read(a)}
            </td>
            <th scope="row">{t(`deckCompare.${key}`)}</th>
            <td>
              <FactBar share={amount(b) / Math.max(amount(a), amount(b), 0.01)} isMore={amount(b) > amount(a)} />
              {read(b)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The sideboards are compared only when one of the decks has one. */
const compareZones = (left: Deck, right: Deck) => ({
  main: compareDecks(left.cards, right.cards),
  side: [...left.cards, ...right.cards].some((card) => card.zone === DeckZone.SIDEBOARD)
    ? compareDecks(left.cards, right.cards, DeckZone.SIDEBOARD)
    : null
});

interface CompareListsProps {
  /** The decks' names, left then right. */
  readonly names: readonly [string, string];
  readonly comparison: DeckComparison;
  readonly cardOf: (name: string) => Card | undefined;
  readonly heading: 'h4' | 'h5';
}

/** One zone of both decks: the counts that differ, what each runs alone and how much they share. */
function CompareLists({ names, comparison, cardOf, heading: Heading }: CompareListsProps) {
  const { t } = useTranslation();
  return (
    <>
      {comparison.different.length > 0 ? (
        <section className="mt-6">
          <Heading className="rule-heading font-display mb-2">{t('deckCompare.differentCounts')}</Heading>
          <ul className="value-rows">
            {comparison.different.map((entry) => (
              <ArtRow
                key={entry.name}
                card={cardOf(entry.name)}
                name={entry.name}
                lead={<b className="compare-count">{entry.left}</b>}
                end={<b className="compare-count">{entry.right}</b>}
              />
            ))}
          </ul>
        </section>
      ) : null}
      <div className="compare-columns">
        {[comparison.onlyLeft, comparison.onlyRight].map((entries, index) => (
          <section key={index} className="min-w-0">
            <Heading className="mb-2 font-semibold break-words text-fg">
              {entries.length === 0
                ? t('deckCompare.noneIn', { name: names[index] })
                : t('deckCompare.onlyIn', { name: names[index], count: entries.length })}
            </Heading>
            {entries.length === 0 ? null : (
              <ul className="value-rows">
                {entries.map((entry) => (
                  <ArtRow
                    key={entry.name}
                    card={cardOf(entry.name)}
                    name={entry.name}
                    lead={<b className="compare-count">{entry.count}</b>}
                  />
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      <p className="mt-5 text-sm text-fg-secondary">{t('deckCompare.shared', { count: comparison.shared })}</p>
    </>
  );
}

/** Two decks side by side by card name: what each runs alone and where the counts differ. */
function DeckCompareModal({ baseDeck, decks, onClose }: DeckCompareModalProps) {
  const { t } = useTranslation();
  const isOpen = baseDeck !== null;
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  useEscapeKey(onClose, isOpen);
  const others = useMemo(() => decks.filter((deck) => deck.id !== baseDeck?.id), [decks, baseDeck]);
  const [otherId, setOtherId] = useState<string | null>(null);
  const other = others.find((deck) => deck.id === otherId) ?? others[0] ?? null;
  const comparison = useMemo(() => (baseDeck && other ? compareZones(baseDeck, other) : null), [baseDeck, other]);

  const cardOf = useMemo(() => {
    const byName = new Map([...(other?.cards ?? []), ...(baseDeck?.cards ?? [])].map((card) => [card.name, card]));
    return (name: string) => byName.get(name);
  }, [baseDeck, other]);

  if (!baseDeck) return null;
  const names = [baseDeck.name, other?.name ?? ''] as const;

  return (
    <div className="modal-overlay animate-fadeIn" role="presentation">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deck-compare-title"
        className="modal-container w-full max-w-4xl max-h-[85vh] overflow-y-auto"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h3 id="deck-compare-title" className="modal-title">
            <ScalesIcon className="text-fg-muted" aria-hidden="true" />
            {t('deckCompare.title')}
          </h3>
          <button type="button" onClick={onClose} className="ghost-button px-2" aria-label={t('common.close')}>
            <LuX aria-hidden="true" />
          </button>
        </div>

        {others.length === 0 || !other || !comparison ? (
          <p className="text-sm text-fg-muted">{t('deckCompare.needTwo')}</p>
        ) : (
          <>
            <div className="compare-head">
              <CompareCover deck={baseDeck} />
              <CompareCover deck={other}>
                <label className="min-w-0">
                  <span className="sr-only">{t('deckCompare.compareWith')}</span>
                  <select
                    data-pick="deck"
                    value={other.id}
                    onChange={(event) => setOtherId(event.target.value)}
                    className="compare-select"
                  >
                    {others.map((deck) => (
                      <option key={deck.id} value={deck.id}>
                        {deck.name}
                      </option>
                    ))}
                  </select>
                </label>
              </CompareCover>
            </div>
            <CompareFacts left={baseDeck} right={other} />

            <CompareLists names={names} comparison={comparison.main} cardOf={cardOf} heading="h4" />
            {comparison.side ? (
              <section className="mt-8" aria-labelledby="deck-compare-side">
                <h4 id="deck-compare-side" className="font-display text-xl text-fg">
                  {t('deck.printFilters.sideboard')}
                </h4>
                <CompareLists names={names} comparison={comparison.side} cardOf={cardOf} heading="h5" />
              </section>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

export default DeckCompareModal;

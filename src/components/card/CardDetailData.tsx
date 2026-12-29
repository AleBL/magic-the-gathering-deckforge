import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuMinus } from 'react-icons/lu';
import { AlertIcon, BanIcon, CrownIcon } from '../icons';
import { Card, CardFace } from '../../types/Card';
import { parseTextWithSymbols } from '../../utils/symbolHelper';
import { DECK_FORMATS, LEGALITY } from '../../types/enums';
import { formatLabelKey } from '../../utils/formatLabel';
import { useEnglishPrices } from '../../hooks/search/useEnglishPrices';
import { formatNumber, formatPrice } from '../../utils/numberFormat';
import { englishCardName, facePrintedText, localizedCardName } from '../../utils/cardFaces';

interface CardDetailDataProps {
  readonly card: Card;
  readonly currentFace: CardFace | null | undefined;
  readonly hidePriceAndLegality: boolean;
  readonly isToken: boolean;
  /** Renders every face stacked (split/aftermath cards, whose text lives only in
   *  the faces and must all be shown at once — there is no side to flip to). */
  readonly allFaces?: CardFace[] | null;
}

/** Name / type / mana / text / P–T block for one face or the whole card.
 *  Both `Card` and `CardFace` are assignable to this shape. */
interface FaceLike {
  name: string;
  printed_name?: string;
  type_line: string;
  printed_type_line?: string;
  mana_cost?: string;
  oracle_text?: string;
  printed_text?: string;
  power?: string;
  toughness?: string;
}

/** Formats shown in the legality grid: the ones the app validates plus the other common ones. */
const LEGALITY_FORMATS = [...DECK_FORMATS, 'historic', 'timeless', 'oathbreaker', 'premodern'] as const;

const EXTRA_FORMAT_NAMES: Record<string, string> = {
  historic: 'Historic',
  timeless: 'Timeless',
  oathbreaker: 'Oathbreaker',
  premodern: 'Premodern'
};

/** The legality lines in order, each with an icon as well as its word: never colour alone. */
const LEGALITY_LINES = [
  { status: LEGALITY.LEGAL, icon: LuCheck, tone: 'text-success', labelKey: 'cardDetails.legalIn' },
  { status: LEGALITY.RESTRICTED, icon: AlertIcon, tone: 'text-warning', labelKey: 'cardDetails.restrictedIn' },
  { status: LEGALITY.BANNED, icon: BanIcon, tone: 'text-danger', labelKey: 'cardDetails.bannedIn' },
  { status: LEGALITY.NOT_LEGAL, icon: LuMinus, tone: 'text-fg-muted', labelKey: 'cardDetails.notLegalIn' }
] as const;

const hasText = (source: FaceLike) => Boolean(source.printed_text || source.oracle_text);

/** Legal formats first, then bans and restrictions, then the formats it is not legal in. */
const STATUS_ORDER: Record<string, number> = {
  [LEGALITY.LEGAL]: 0,
  [LEGALITY.BANNED]: 1,
  [LEGALITY.RESTRICTED]: 1
};

export function CardDetailData({ card, currentFace, hidePriceAndLegality, isToken, allFaces }: CardDetailDataProps) {
  const { t } = useTranslation();
  // A non-English printing has no Scryfall price; the English printing's stands in, as the
  // search's caption already shows it. The sheet said "No price" beside a card the grid priced.
  const asList = useMemo(() => [card], [card]);
  const english = useEnglishPrices(asList).get(card.id);

  // Rules-reference order: name and cost on one line, type, rules text, then the body.
  const renderFace = (source: FaceLike, isTitle: boolean, key?: string | number) => (
    <div key={key} className="space-y-2">
      <div className={`flex items-start justify-between gap-3 ${isTitle ? 'md:pr-8' : ''}`}>
        {isTitle ? (
          <h2
            id="modal-card-title"
            className="font-book text-[length:calc(1.875rem*var(--text-k))] font-semibold leading-tight text-fg lining-nums"
          >
            {localizedCardName(source)}
            {englishCardName(source) ? (
              <small className="english-name" lang="en">
                {englishCardName(source)}
              </small>
            ) : null}
          </h2>
        ) : (
          <h3 className="font-book text-lg font-semibold text-fg lining-nums">{localizedCardName(source)}</h3>
        )}
        {source.mana_cost && (
          <span
            className="flex items-center flex-wrap justify-end gap-0.5 pt-1 shrink-0"
            aria-label={t('cardDetails.manaCostLabel')}
          >
            {parseTextWithSymbols(source.mana_cost, true)}
          </span>
        )}
      </div>
      <p className="font-book italic text-[length:calc(1.0625rem*var(--text-k))] text-fg-secondary lining-nums">
        {source.printed_type_line || source.type_line}
      </p>
      {/* The rules text in its own box, as on the printed card, with the P/T stamped on its
          corner. */}
      {hasText(source) && (
        <p className="font-book text-[length:calc(1.0625rem*var(--text-k))] leading-relaxed text-fg whitespace-pre-line px-3.5 pt-3 pb-4 bg-surface-2 border border-line-strong rounded-lg lining-nums">
          {parseTextWithSymbols(source.printed_text || source.oracle_text)}
        </p>
      )}
      {source.power && source.toughness && (
        <p className={`flex justify-end ${hasText(source) ? 'relative -mt-[22px] mr-3' : ''}`}>
          <span
            className="font-display text-[length:calc(1.0625rem*var(--text-k))] px-3 py-0.5 rounded-md border-[1.5px] border-gilt-line bg-surface-1 text-fg"
            aria-label={t('cardDetails.powerToughnessLabel')}
          >
            {source.power}/{source.toughness}
          </span>
        </p>
      )}
    </div>
  );

  const showAllFaces = !!allFaces && allFaces.length > 1;
  const titleSource: FaceLike = currentFace ?? card;
  const prices = [
    {
      key: 'usd',
      label: t('common.usd'),
      value: card.prices?.usd ? formatPrice(Number(card.prices.usd), 'usd') : null
    },
    {
      key: 'eur',
      label: t('common.eur'),
      value: card.prices?.eur ? formatPrice(Number(card.prices.eur), 'eur') : null
    },
    { key: 'tix', label: t('common.tix'), value: card.prices?.tix ? formatNumber(Number(card.prices.tix), 2) : null }
  ].filter((price) => price.value);
  // Scryfall sends every format it tracks; the Card type only names the ones the app validates.
  const legalityMap: Record<string, string | undefined> = card.legalities ?? {};
  const legalities = LEGALITY_FORMATS.filter((format) => legalityMap[format]).sort(
    (a, b) => (STATUS_ORDER[legalityMap[a]!] ?? 2) - (STATUS_ORDER[legalityMap[b]!] ?? 2)
  );

  return (
    <>
      {card.isCommander && (
        <span className="inline-flex self-start items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-warning-soft text-warning border border-warning/40">
          <CrownIcon className="text-xs shrink-0" />
          {t('cardDetails.commanderBadge')}
        </span>
      )}

      {showAllFaces ? (
        <div className="card-faces flex flex-col gap-3 divide-y divide-line [&>*+*]:pt-3">
          <h2
            id="modal-card-title"
            className="font-book text-[length:calc(1.875rem*var(--text-k))] font-semibold leading-tight text-fg lining-nums"
          >
            {localizedCardName(card)}
          </h2>
          {allFaces!.map((face, index) => renderFace({ ...face, ...facePrintedText(face, index) }, false, index))}
        </div>
      ) : (
        renderFace(titleSource, true)
      )}

      {/* Ruled entries on dotted lines, like the book's contents. */}
      <dl className="card-facts grid grid-cols-[auto_1fr] gap-x-4 text-sm pt-1">
        <dt className="text-fg-muted">{t('cardDetails.rarityLabel')}</dt>
        <dd className="text-fg">{t(`search.${card.rarity.toLowerCase()}`, { defaultValue: card.rarity })}</dd>
        <dt className="text-fg-muted">{t('cardDetails.setLabel')}</dt>
        <dd className="text-fg">{card.set_name}</dd>
        {card.artist && (
          <>
            <dt className="text-fg-muted">{t('cardDetails.artistLabel')}</dt>
            <dd className="text-fg">{card.artist}</dd>
          </>
        )}
        {!isToken && !hidePriceAndLegality && (
          <>
            <dt className="text-fg-muted">{t('stats.prices')}</dt>
            <dd className="text-fg">
              {prices.length > 0 ? (
                <span className="flex flex-wrap gap-x-4 gap-y-0.5">
                  {prices.map((price) => (
                    <span key={price.key}>
                      <span className="text-fg-muted">{price.label}</span>{' '}
                      <span className="text-gilt tabular-nums">{price.value}</span>
                    </span>
                  ))}
                </span>
              ) : english && (english.usd || english.eur) ? (
                <span className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5">
                  {english.usd ? (
                    <span>
                      <span className="text-fg-muted">{t('common.usd')}</span>{' '}
                      <span className="text-gilt tabular-nums">~{formatPrice(Number(english.usd), 'usd')}</span>
                    </span>
                  ) : null}
                  {english.eur ? (
                    <span>
                      <span className="text-fg-muted">{t('common.eur')}</span>{' '}
                      <span className="text-gilt tabular-nums">~{formatPrice(Number(english.eur), 'eur')}</span>
                    </span>
                  ) : null}
                  <span className="basis-full text-xs text-fg-muted">{t('search.englishPriceHint')}</span>
                </span>
              ) : (
                <span className="text-fg-muted">{t('cardDetails.noPrice')}</span>
              )}
            </dd>
          </>
        )}
      </dl>

      {legalities.length > 0 && !isToken && !hidePriceAndLegality && (
        <div className="pt-2.5">
          <h3 className="rule-heading font-display mb-2.5">{t('cardDetails.legality')}</h3>
          {/* Where the card is allowed, then where it is restricted or banned, then where it is
              not: plain lists, where thirteen tags differed only by their edge. */}
          <div className="legality-lines">
            {LEGALITY_LINES.map(({ status, icon: Icon, tone, labelKey }) => {
              const formats = legalities.filter((format) => legalityMap[format] === status);
              if (formats.length === 0) return null;
              return (
                <p key={status} className={`legality-line legality-line-${status.replace('_', '-')}`}>
                  <span className="legality-line-label">
                    <Icon className={tone} aria-hidden="true" />
                    {t(labelKey)}
                  </span>
                  <span className="legality-line-formats">
                    {formats.map((format) => EXTRA_FORMAT_NAMES[format] ?? t(formatLabelKey(format))).join(' · ')}
                  </span>
                </p>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

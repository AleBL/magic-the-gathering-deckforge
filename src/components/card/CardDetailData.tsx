import { useTranslation } from 'react-i18next';
import { LuBan, LuCheck, LuCircleAlert, LuCrown, LuMinus } from 'react-icons/lu';
import { Card, CardFace } from '../../types/Card';
import { parseTextWithSymbols } from '../../utils/symbolHelper';
import { DECK_FORMATS, LEGALITY } from '../../types/enums';
import { formatLabelKey } from '../../utils/formatLabel';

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

/** Formats shown in the legality grid: the five the app validates plus the other common ones. */
const LEGALITY_FORMATS = [
  ...DECK_FORMATS,
  'pioneer',
  'legacy',
  'historic',
  'timeless',
  'brawl',
  'oathbreaker',
  'premodern'
] as const;

const EXTRA_FORMAT_NAMES: Record<string, string> = {
  pioneer: 'Pioneer',
  legacy: 'Legacy',
  historic: 'Historic',
  timeless: 'Timeless',
  brawl: 'Brawl',
  oathbreaker: 'Oathbreaker',
  premodern: 'Premodern'
};

/** Status always carries an icon and a word, never colour alone; on a legal or not-legal stamp
 *  the word is for screen readers, a ban or restriction shows it. */
function LegalityStatus({ status }: { status: string }) {
  const { t } = useTranslation();
  if (status === LEGALITY.LEGAL)
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-success">
        <LuCheck className="shrink-0" aria-hidden="true" />
        <span className="sr-only">{t('cardDetails.legal')}</span>
      </span>
    );
  if (status === LEGALITY.BANNED)
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-danger">
        <LuBan className="shrink-0" aria-hidden="true" />
        {t('cardDetails.banned')}
      </span>
    );
  if (status === LEGALITY.RESTRICTED)
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-warning">
        <LuCircleAlert className="shrink-0" aria-hidden="true" />
        {t('cardDetails.restricted')}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-fg-muted">
      <LuMinus className="shrink-0" aria-hidden="true" />
      <span className="sr-only">{t('cardDetails.notLegal')}</span>
    </span>
  );
}

const hasText = (source: FaceLike) => Boolean(source.printed_text || source.oracle_text);

/** Legal formats first, then bans and restrictions, then the formats it is not legal in. */
const STATUS_ORDER: Record<string, number> = {
  [LEGALITY.LEGAL]: 0,
  [LEGALITY.BANNED]: 1,
  [LEGALITY.RESTRICTED]: 1
};

export function CardDetailData({ card, currentFace, hidePriceAndLegality, isToken, allFaces }: CardDetailDataProps) {
  const { t } = useTranslation();

  // Rules-reference order: name and cost on one line, type, rules text, then the body.
  const renderFace = (source: FaceLike, isTitle: boolean, key?: string | number) => (
    <div key={key} className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        {isTitle ? (
          <h2 id="modal-card-title" className="font-book text-[30px] font-semibold leading-tight text-fg lining-nums">
            {source.printed_name || source.name}
          </h2>
        ) : (
          <h3 className="font-book text-lg font-semibold text-fg lining-nums">{source.printed_name || source.name}</h3>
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
      <p className="font-book italic text-[17px] text-fg-secondary lining-nums">
        {source.printed_type_line || source.type_line}
      </p>
      {/* The rules text in its own box, as on the printed card, with the P/T stamped on its
          corner. */}
      {hasText(source) && (
        <p className="font-book text-[17px] leading-relaxed text-fg whitespace-pre-line px-3.5 pt-3 pb-4 bg-surface-2 border border-line-strong rounded-lg lining-nums">
          {parseTextWithSymbols(source.printed_text || source.oracle_text)}
        </p>
      )}
      {source.power && source.toughness && (
        <p className={`flex justify-end ${hasText(source) ? 'relative -mt-[22px] mr-3' : ''}`}>
          <span
            className="font-display text-[17px] px-3 py-0.5 rounded-md border-[1.5px] border-gilt bg-surface-1 text-fg"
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
    { key: 'usd', label: t('common.usd'), value: card.prices?.usd ? `$${card.prices.usd}` : null },
    { key: 'eur', label: t('common.eur'), value: card.prices?.eur ? `€${card.prices.eur}` : null },
    { key: 'tix', label: t('common.tix'), value: card.prices?.tix ?? null }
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
          <LuCrown className="text-xs shrink-0" />
          {t('cardDetails.commanderBadge')}
        </span>
      )}

      {showAllFaces ? (
        <div className="flex flex-col gap-3 divide-y divide-line [&>*+*]:pt-3">
          <h2 id="modal-card-title" className="font-book text-[30px] font-semibold leading-tight text-fg lining-nums">
            {card.printed_name || card.name}
          </h2>
          {allFaces!.map((face, index) => renderFace(face, false, index))}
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
          {/* Each format as a stamped tag, like the format tag on a deck. */}
          <ul className="flex flex-wrap gap-1.5">
            {legalities.map((format) => (
              <li key={format} className={`legality-stamp legality-stamp-${legalityMap[format]!.replace('_', '-')}`}>
                <span className="font-display">{EXTRA_FORMAT_NAMES[format] ?? t(formatLabelKey(format))}</span>
                <LegalityStatus status={legalityMap[format]!} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

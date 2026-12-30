import { useState, Dispatch, SetStateAction, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { FilterIcon, UndoIcon } from '../icons';
import { SearchFilters as SearchFiltersType } from '../../types';
import { KEYWORD_OPTIONS, ORACLE_TAG_OPTIONS, toLabelKey } from '../../constants/searchOptions';
import { countActiveFilters, countAllFilters } from '../../utils/searchQuery';
import { useSearchFilters } from '../../hooks/useSearchFilters';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { usePendingAction } from '../../hooks/usePendingAction';
import BottomSheet from '../ui/BottomSheet';
import { useDeckStore } from '../../store/useDeckStore';
import { DECK_FORMATS, DeckFormatType } from '../../types/enums';
import { formatLabelKey } from '../../utils/formatLabel';

interface SearchFiltersProps {
  filters: SearchFiltersType;
  setFilters: Dispatch<SetStateAction<SearchFiltersType>>;
  /**
   * Extra controls rendered inside the mobile bottom sheet only. Below `sm`
   * the search screen hides its whole filter row (the navbar page menu opens
   * this sheet instead), so the controls that live in that row — color/type
   * quick filters, card size — are re-homed here to stay reachable.
   */
  mobileExtras?: ReactNode;
  /** The fields laid out in place, always open: no button, no panel to close. */
  inline?: boolean;
  /** Extra controls for the advanced panel, shared by the desktop dropdown and the sheet. */
  extraFilters?: ReactNode;
  /**
   * Hides the community-tag filter. Those tags are Scryfall-side metadata, so a screen that
   * filters cards it already holds (the collection, offline) has no way to honour them —
   * leaving the control visible would offer a filter that quietly does nothing.
   */
  hideOracleTag?: boolean;
}

// Pairs with Tailwind's `sm` breakpoint used by the dropdown markup below.
const MOBILE_QUERY = '(max-width: 639px)';

const FIELD_CLASS =
  'w-full h-11 px-3 bg-surface-1 border border-line-strong rounded-lg text-sm font-medium text-fg focus:ring-2 focus:ring-focus focus:border-accent/50 transition placeholder:font-normal placeholder:text-fg-muted';

/** Mana values offered as one-click choices; the last one means "this much or more". */
const CMC_CHOICES = ['0', '1', '2', '3', '4', '5', '6', '7+'];

function SearchFilters({
  filters,
  setFilters,
  mobileExtras,
  inline = false,
  extraFilters,
  hideOracleTag
}: SearchFiltersProps) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const { rarities, clearFilters, setRarity, setCmc, setField } = useSearchFilters(filters, setFilters);
  useEscapeKey(() => setIsExpanded(false), isExpanded && !isMobile);

  // The navbar's mobile page menu asks us to open via the shared pendingAction
  // channel (same mechanism keyboard shortcuts use).
  usePendingAction({
    'open-search-filters': () => setIsExpanded(true)
  });

  // The formats the app validates, the deck being edited first so its cards are one click away.
  const deckFormat = useDeckStore((state) =>
    state.editingDeck.deckId && state.editingDeck.deckFormat !== DeckFormatType.FREEFORM
      ? state.editingDeck.deckFormat
      : null
  );
  const formatChoices: string[] = deckFormat
    ? [deckFormat, ...DECK_FORMATS.filter((format) => format !== deckFormat)]
    : [...DECK_FORMATS];

  // Derived from the query builder, so a field added there cannot be forgotten here.
  const activeFilterCount = countActiveFilters(filters);
  const hasActiveFilters = activeFilterCount > 0;
  const clearable = countAllFilters(filters);

  const fieldLabel = (htmlFor: string, label: string) => (
    <label htmlFor={htmlFor} className="form-label">
      {label}
    </label>
  );

  // A group's name in the book's capitals with a gilt rule, like a section of a deck.
  // On the search page the groups come right under the page's name; in the window they have its title above.
  const GroupHeading = inline ? 'h2' : 'h3';
  const groupTitle = (label: string) => <GroupHeading className="rule-heading font-display mb-3">{label}</GroupHeading>;

  // One click instead of a select or a number field. A radiogroup: the choices exclude each
  // other, and picking the chosen one again clears it.
  const choiceClass = (selected: boolean, numeral = false) =>
    `min-h-11 sm:min-h-9 rounded-lg border text-sm transition-colors cursor-pointer ${
      numeral ? 'min-w-11 sm:min-w-9 px-2 font-display' : 'px-3 font-medium'
    } ${
      selected
        ? 'bg-select-soft border-select text-fg'
        : 'bg-surface-1 border-line-strong text-fg-secondary hover:bg-surface-2 hover:text-fg'
    }`;

  // Two columns only in the desktop dropdown, which is wide enough for them; the mobile
  // sheet stays a single column.
  const renderTextFields = (wide: boolean) => (
    <div className={wide ? 'grid grid-cols-2 gap-x-5 gap-y-4 items-start' : 'space-y-4'}>
      <div>
        {fieldLabel('filter-text', t('search.containsText'))}
        <input
          id="filter-text"
          type="text"
          value={filters.text}
          onChange={(e) => setField('text', e.target.value)}
          placeholder={t('search.containsTextPlaceholder')}
          className={FIELD_CLASS}
        />
        <p className="mt-1 text-xs leading-snug text-fg-muted">{t('search.textLanguageHint')}</p>
      </div>

      <div>
        {fieldLabel('filter-exclude-text', t('search.excludesText'))}
        <input
          id="filter-exclude-text"
          type="text"
          value={filters.excludeText}
          onChange={(e) => setField('excludeText', e.target.value)}
          placeholder={t('search.excludesTextPlaceholder')}
          className={FIELD_CLASS}
        />
      </div>

      <div>
        {fieldLabel('filter-keyword', t('search.keyword'))}
        <select
          id="filter-keyword"
          value={filters.keyword}
          onChange={(e) => setField('keyword', e.target.value)}
          className={FIELD_CLASS}
        >
          <option value="">{t('search.any')}</option>
          {KEYWORD_OPTIONS.map((keyword) => (
            <option key={keyword} value={keyword}>
              {t(`search.keywords.${toLabelKey(keyword)}`)}
            </option>
          ))}
        </select>
      </div>

      <div className={hideOracleTag ? 'hidden' : undefined}>
        {fieldLabel('filter-oracle-tag', t('search.oracleTag'))}
        <select
          id="filter-oracle-tag"
          value={filters.oracleTag}
          onChange={(e) => setField('oracleTag', e.target.value)}
          className={FIELD_CLASS}
        >
          <option value="">{t('search.any')}</option>
          {ORACLE_TAG_OPTIONS.map((tag) => (
            <option key={tag} value={tag}>
              {t(`search.oracleTags.${toLabelKey(tag)}`)}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs leading-snug text-fg-muted">{t('search.oracleTagHint')}</p>
      </div>
    </div>
  );

  // Named groups instead of one long form with a fold: what the collection holds, the card's
  // rarity and cost, its text, its stats. The footer stays at the bottom of the panel while the
  // groups scroll, so clearing and closing never need a scroll down.
  //
  // In the dropdown, a container wide enough (@4xl, the search and collection tabs; not the
  // editor's search pane) lays the groups out as two columns: the collection and what the card
  // is on the left, its text and its stats on the right. With the stats under the left column it
  // was the tallest by far and "Atributos" fell below the panel's fold.
  const renderFilterFields = (wide: boolean) => {
    const leftGroups = (
      <>
        {extraFilters ? <div>{extraFilters}</div> : null}

        <div>
          {groupTitle(t('search.groupCard'))}
          <div className="space-y-4">
            <div>
              <span id="filter-rarity-label" className="form-label">
                {t('search.rarity')}
              </span>
              <div role="radiogroup" aria-labelledby="filter-rarity-label" className="flex flex-wrap gap-1.5">
                {rarities.map((rarity) => (
                  <button
                    key={rarity.value}
                    type="button"
                    role="radio"
                    aria-checked={filters.rarity === rarity.value}
                    onClick={() => setRarity(rarity.value)}
                    data-rarity={rarity.value || undefined}
                    className={`${choiceClass(filters.rarity === rarity.value)} inline-flex items-center gap-2`}
                  >
                    {rarity.value ? <span className="rarity-gem" aria-hidden="true" /> : null}
                    {rarity.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span id="filter-format-label" className="form-label">
                {t('search.formatFilter')}
              </span>
              <div role="radiogroup" aria-labelledby="filter-format-label" className="flex flex-wrap gap-1.5">
                {formatChoices.map((format) => (
                  <button
                    key={format}
                    type="button"
                    role="radio"
                    aria-checked={filters.format === format}
                    onClick={() => setField('format', filters.format === format ? '' : format)}
                    className={choiceClass(filters.format === format)}
                  >
                    {format === deckFormat
                      ? t('search.formatOfDeck', { format: t(formatLabelKey(format)) })
                      : t(formatLabelKey(format))}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span id="filter-cmc-label" className="form-label">
                {t('search.cmc')}
              </span>
              <div role="radiogroup" aria-labelledby="filter-cmc-label" className="filter-cmc flex flex-wrap gap-1.5">
                {CMC_CHOICES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={filters.cmc === value}
                    onClick={() => setCmc(filters.cmc === value ? '' : value)}
                    className={choiceClass(filters.cmc === value, true)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </>
    );
    const rightGroups = (
      <>
        <div>
          {groupTitle(t('search.groupText'))}
          {renderTextFields(wide)}
        </div>

        <div>
          {groupTitle(t('search.groupStats'))}
          <div className={wide ? 'grid grid-cols-4 gap-3' : 'grid grid-cols-2 gap-3'}>
            <div>
              {fieldLabel('filter-power', t('search.power'))}
              <input
                id="filter-power"
                type="text"
                inputMode="text"
                value={filters.power}
                onChange={(e) => setField('power', e.target.value)}
                placeholder={t('search.statPlaceholder')}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              {fieldLabel('filter-toughness', t('search.toughness'))}
              <input
                id="filter-toughness"
                type="text"
                inputMode="text"
                value={filters.toughness}
                onChange={(e) => setField('toughness', e.target.value)}
                placeholder={t('search.statPlaceholder')}
                className={FIELD_CLASS}
              />
            </div>
          </div>
        </div>
      </>
    );

    return (
      <>
        {wide ? (
          <div className="grid gap-5 @4xl:grid-cols-2 @4xl:gap-x-8 @4xl:items-start">
            <div className="grid gap-5">{leftGroups}</div>
            <div className="grid gap-5">{rightGroups}</div>
          </div>
        ) : (
          <>
            {leftGroups}
            {rightGroups}
          </>
        )}

        <div
          className={`sticky bottom-0 z-10 flex items-center gap-2.5 pt-3 border-t border-line-strong ${
            inline ? 'filters-foot bg-surface-0 pb-3' : wide ? 'bg-surface-1 -mx-5 px-5 pb-4' : 'bg-surface-1 pb-1'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              clearFilters();
              setIsExpanded(false);
            }}
            disabled={clearable === 0}
            // With nothing to clear it is quiet text, not a grey slab beside "Show cards".
            className="flex-1 min-h-11 flex items-center justify-center gap-2 px-4 bg-surface-2 hover:bg-danger-soft text-fg-secondary hover:text-danger border border-transparent hover:border-danger/40 text-sm font-semibold rounded-lg transition-colors duration-300 disabled:bg-transparent disabled:text-fg-muted disabled:hover:border-transparent disabled:cursor-not-allowed"
          >
            <UndoIcon className={clearable > 0 ? 'animate-spin-slow once' : ''} />
            {clearable > 0 ? t('search.clearFiltersCount', { count: clearable }) : t('search.clearFilters')}
          </button>
          {inline ? null : (
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="primary-button flex-1 min-h-11 text-sm"
            >
              {t('search.showCards')}
            </button>
          )}
        </div>
      </>
    );
  };

  if (inline) return renderFilterFields(false);

  return (
    <div className="relative inline-block text-left z-20">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        // A tool, not a tag: gilt outline and icon at rest, the selection's sea green while open
        // or while any filter is set.
        className={`flex items-center gap-2 px-4 h-10 max-sm:h-11 rounded-lg transition duration-300 font-semibold text-sm cursor-pointer border-[1.5px] shadow-sm active:scale-95 ${
          isExpanded || hasActiveFilters
            ? 'bg-select-soft text-fg border-select '
            : 'bg-surface-1 text-fg border-gilt-line hover:bg-surface-2'
        }`}
        title={t('search.advancedFilters')}
      >
        <FilterIcon
          className={`text-sm shrink-0 transition-colors duration-300 ${hasActiveFilters ? 'text-select' : 'text-gilt'}`}
        />
        <span>{t('search.advancedFilters')}</span>
        {/* How many are set, not just that some are: the panel hides most of them. */}
        {hasActiveFilters ? (
          <>
            <span key={activeFilterCount} className="filter-count count-roll" aria-hidden="true">
              {activeFilterCount}
            </span>
            <span className="sr-only">{t('search.activeFilterCount', { count: activeFilterCount })}</span>
          </>
        ) : null}
      </button>

      {isExpanded && !isMobile ? (
        <>
          {/* Backdrop click is a mouse-only convenience; Escape provides the keyboard-equivalent action. */}
          <div className="fixed inset-0 z-30" onClick={() => setIsExpanded(false)} aria-hidden="true" />
          {/* Bounded by the space left below the trigger, not by a fixed height: a flat cap
              made tall screens scroll for no reason, and `100dvh` alone ignored that the
              panel starts ~20rem down the page and would run off the bottom. Never wider than
              the row it opens from (100cqw): in the editor's narrow search pane, which clips,
              a fixed 34rem ran past the pane's edge. */}
          <div className="absolute left-0 mt-2 w-[34rem] @4xl:w-[54rem] max-w-[100cqw] max-h-[max(18rem,calc(100dvh-20rem))] overflow-y-auto overscroll-contain rounded-2xl shadow-2xl bg-surface-1/98 backdrop-blur-xl border border-line px-5 pt-5 z-40 space-y-5 animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-200">
            <div className="flex items-center justify-between">
              <span className="font-display text-[length:calc(1.0625rem*var(--text-k))] font-semibold text-fg block">
                {t('search.advancedFilters')}
              </span>
              <button onClick={() => setIsExpanded(false)} className="close-button" aria-label={t('common.close')}>
                <LuX />
              </button>
            </div>
            {renderFilterFields(true)}
          </div>
        </>
      ) : null}

      {/* Bottom sheet below sm: the anchored dropdown is cramped inside the
          sticky search header on phones. */}
      <BottomSheet
        isOpen={isExpanded && isMobile}
        onClose={() => setIsExpanded(false)}
        labelledBy="search-filters-sheet-title"
        className="search-filters-sheet space-y-5"
      >
        <div className="flex items-center justify-between">
          <span
            id="search-filters-sheet-title"
            className="font-display text-[length:calc(1.0625rem*var(--text-k))] font-semibold text-fg block"
          >
            {t('search.advancedFilters')}
          </span>
          <button
            onClick={() => setIsExpanded(false)}
            // `-mr-2` is deliberately absent: it pushed the button 8px past the sheet's right
            // edge, which is the horizontal scroll. The other three keep the 44px tap target
            // from changing the row's layout.
            className="close-button -my-2"
            aria-label={t('common.close')}
          >
            <LuX />
          </button>
        </div>
        {mobileExtras}
        {renderFilterFields(false)}
      </BottomSheet>
    </div>
  );
}

export default SearchFilters;

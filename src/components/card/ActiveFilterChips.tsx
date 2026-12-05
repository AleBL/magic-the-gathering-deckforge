import { Dispatch, SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { SearchFilters } from '../../types';
import { EMPTY_SEARCH_FILTERS } from '../../constants';
import { toLabelKey } from '../../constants/searchOptions';
import { OwnershipFilter } from '../../hooks/useCollectionOwnership';

type ClearableField = 'rarity' | 'cmc' | 'text' | 'excludeText' | 'keyword' | 'oracleTag' | 'power' | 'toughness';

interface ActiveFilterChipsProps {
  filters: SearchFilters;
  setFilters: Dispatch<SetStateAction<SearchFilters>>;
  ownership: OwnershipFilter;
  onOwnershipChange: (value: OwnershipFilter) => void;
}

/**
 * What the advanced panel is filtering by, on the search screen itself: one chip per filter,
 * each removable, and a way to clear them all. Behind the panel's button they showed only as a
 * dot. Colour and type are left out: their own buttons stay in view and show it already.
 */
export function ActiveFilterChips({ filters, setFilters, ownership, onOwnershipChange }: ActiveFilterChipsProps) {
  const { t } = useTranslation();

  const clearField = (field: ClearableField) => () => setFilters((prev) => ({ ...prev, [field]: '' }));
  const quoted = (label: string, value: string) => `${label}: “${value}”`;

  const chips: { key: string; label: string; clear: () => void }[] = [];
  if (ownership !== 'all') {
    chips.push({
      key: 'ownership',
      label: t(ownership === 'owned' ? 'search.ownershipOwned' : 'search.ownershipMissing'),
      clear: () => onOwnershipChange('all')
    });
  }
  if (filters.rarity) chips.push({ key: 'rarity', label: t(`search.${filters.rarity}`), clear: clearField('rarity') });
  if (filters.cmc) chips.push({ key: 'cmc', label: `${t('search.cmc')} ${filters.cmc}`, clear: clearField('cmc') });
  if (filters.text.trim()) {
    chips.push({
      key: 'text',
      label: quoted(t('search.containsText'), filters.text.trim()),
      clear: clearField('text')
    });
  }
  if (filters.excludeText.trim()) {
    chips.push({
      key: 'excludeText',
      label: quoted(t('search.excludesText'), filters.excludeText.trim()),
      clear: clearField('excludeText')
    });
  }
  if (filters.keyword) {
    chips.push({
      key: 'keyword',
      label: t(`search.keywords.${toLabelKey(filters.keyword)}`),
      clear: clearField('keyword')
    });
  }
  if (filters.oracleTag) {
    chips.push({
      key: 'oracleTag',
      label: t(`search.oracleTags.${toLabelKey(filters.oracleTag)}`),
      clear: clearField('oracleTag')
    });
  }
  if (filters.power.trim()) {
    chips.push({ key: 'power', label: `${t('search.power')} ${filters.power.trim()}`, clear: clearField('power') });
  }
  if (filters.toughness.trim()) {
    chips.push({
      key: 'toughness',
      label: `${t('search.toughness')} ${filters.toughness.trim()}`,
      clear: clearField('toughness')
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.clear}
          aria-label={t('search.removeFilter', { filter: chip.label })}
          className="group inline-flex items-center gap-1.5 min-h-11 sm:min-h-[30px] pl-3 pr-2 rounded-full border border-select bg-select-soft text-sm font-medium text-fg transition-colors hover:bg-surface-2"
        >
          <span>{chip.label}</span>
          <LuX className="text-xs text-fg-secondary group-hover:text-accent" aria-hidden="true" />
        </button>
      ))}
      <button
        type="button"
        onClick={() => {
          setFilters(EMPTY_SEARCH_FILTERS);
          onOwnershipChange('all');
        }}
        className="ml-1.5 min-h-11 sm:min-h-0 text-sm font-medium text-accent underline underline-offset-[3px] decoration-gilt/70 hover:decoration-accent"
      >
        {t('search.clearAll')}
      </button>
    </div>
  );
}

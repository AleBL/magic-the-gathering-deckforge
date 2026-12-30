import { RefObject, useLayoutEffect, useRef, useState } from 'react';
import { useCollectionSettings } from '../../store/useCollectionSettings';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LuChevronDown } from 'react-icons/lu';
import { GridIcon, GrimoireIcon, ListIcon, SlidersIcon } from '../icons';
import { CardSize } from '../../types';
import CardSizeSelector from '../card/CardSizeSelector';
import { GroupCriteria, SortCriteria } from '../../types/enums';
import { ViewMode } from '../../hooks/useDeckPreviewState';
import { useEscapeKey } from '../../hooks/useEscapeKey';

interface DeckDisplayOptionsProps {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  groupBy: GroupCriteria;
  setGroupBy: (group: GroupCriteria) => void;
  sortBy: SortCriteria;
  setSortBy: (sort: SortCriteria) => void;
  cardSize: CardSize;
  onCardSizeChange?: (size: CardSize) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  /**
   * The deck's More menu opens these options: from sm up the own button hides and the panel
   * hangs from this element instead. On a phone the own button stays.
   */
  anchorRef: RefObject<HTMLElement | null>;
}

interface OptionGroupProps<T extends string> {
  label: string;
  columns: string;
  value: T;
  onChange: (value: T) => void;
  options: [T, string][];
}

function OptionGroup<T extends string>({ label, columns, value, onChange, options }: OptionGroupProps<T>) {
  return (
    <div className="space-y-2">
      <span className="display-settings-section-label">{label}</span>
      <div className={`grid ${columns} gap-1.5`}>
        {options.map(([key, name]) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            aria-pressed={value === key}
            className={`option-toggle-btn-compact ${value === key ? 'option-toggle-btn-compact-active' : ''}`}
            title={name}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Dropdown controlling deck view mode, grouping, sorting, and card size. */
export function DeckDisplayOptions({
  viewMode,
  setViewMode,
  groupBy,
  setGroupBy,
  sortBy,
  setSortBy,
  cardSize,
  onCardSizeChange,
  isOpen,
  setIsOpen,
  anchorRef
}: DeckDisplayOptionsProps) {
  const { t } = useTranslation();
  const showDeckGap = useCollectionSettings((state) => state.showDeckGap);
  const setShowDeckGap = useCollectionSettings((state) => state.setShowDeckGap);
  useEscapeKey(() => setIsOpen(false), isOpen);

  const buttonRef = useRef<HTMLButtonElement>(null);
  // Right edge (from viewport right) and top of the dropdown, computed from the
  // trigger so the panel can be portaled to <body> and escape the deck pane's
  // overflow clipping. Recomputed while open so scroll/resize keep it aligned.
  const [anchor, setAnchor] = useState<{ top: number; right: number } | null>(null);

  useLayoutEffect(() => {
    if (!isOpen) return undefined;
    const update = () => {
      const own = buttonRef.current;
      const target = own && own.offsetParent !== null ? own : (anchorRef.current ?? own);
      const rect = target?.getBoundingClientRect();
      if (rect) setAnchor({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [isOpen, anchorRef]);

  return (
    // The wrapper hides rather than the button: the button's own class sets its display.
    <div className="relative inline-block text-left sm:hidden">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`display-settings-btn ${isOpen ? 'display-settings-btn-active' : ''}`}
        title={t('common.displaySettings')}
        aria-label={t('common.viewMode')}
      >
        <SlidersIcon className="text-xs shrink-0 text-accent" />
        <LuChevronDown
          className="text-xs shrink-0 opacity-70 transition-transform duration-200"
          style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}
          aria-hidden="true"
        />
      </button>
      {isOpen && anchor
        ? createPortal(
            <>
              {/* Backdrop click is a mouse-only convenience; Escape provides the keyboard-equivalent action. */}
              <div
                className="fixed inset-0 z-[var(--z-backdrop)]"
                onClick={() => setIsOpen(false)}
                aria-hidden="true"
              />
              <div
                className="display-settings-dropdown"
                style={{ position: 'fixed', top: anchor.top, right: anchor.right, marginTop: 0 }}
              >
                <div className="space-y-2">
                  <span className="display-settings-section-label">{t('common.viewMode')}</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { mode: 'list', label: t('common.listView'), icon: ListIcon },
                        { mode: 'grid', label: t('common.gridView'), icon: GridIcon },
                        { mode: 'stack', label: t('strategy.stackView'), icon: GrimoireIcon }
                      ] as const
                    ).map(({ mode, label, icon: Icon }) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setViewMode(mode)}
                        aria-pressed={viewMode === mode}
                        className={`option-toggle-btn ${viewMode === mode ? 'option-toggle-btn-active' : ''}`}
                      >
                        <Icon className="text-sm" />
                        <span className="text-xs leading-none">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <OptionGroup
                  label={t('deck.groupBy')}
                  columns="grid-cols-2"
                  value={groupBy}
                  onChange={setGroupBy}
                  options={[
                    ['none', t('deck.groupNone')],
                    ['type', t('deck.groupType')],
                    ['cmc', t('deck.groupCmc')],
                    ['color', t('deck.groupColor')]
                  ]}
                />
                <OptionGroup
                  label={t('deck.sortBy')}
                  columns="grid-cols-3"
                  value={sortBy}
                  onChange={setSortBy}
                  options={[
                    ['name', t('deck.sortName')],
                    ['cmc', t('deck.sortCmc')],
                    ['rarity', t('deck.sortRarity')]
                  ]}
                />

                {viewMode !== 'list' && onCardSizeChange ? (
                  <div className="space-y-2">
                    <span className="display-settings-section-label">{t('search.cardSize')}</span>
                    <CardSizeSelector selectedSize={cardSize} onSizeChange={onCardSizeChange} />
                  </div>
                ) : null}

                {/* Where the collection summary comes back from, after being dismissed on a deck. */}
                <div className="space-y-2">
                  <span className="display-settings-section-label">{t('collection.tab')}</span>
                  <button
                    type="button"
                    onClick={() => setShowDeckGap(!showDeckGap)}
                    aria-pressed={showDeckGap}
                    className={`option-toggle-btn-compact w-full ${showDeckGap ? 'option-toggle-btn-compact-active' : ''}`}
                    title={t('collection.deckGapToggle')}
                  >
                    {t('collection.deckGapToggle')}
                  </button>
                </div>
              </div>
            </>,
            document.body
          )
        : null}
    </div>
  );
}

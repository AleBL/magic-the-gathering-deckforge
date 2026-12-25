import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LuChevronDown, LuFolderOpen, LuGrid3X3, LuList, LuSlidersHorizontal, LuSquareCheck } from 'react-icons/lu';
import { GrimoireIcon } from '../icons';
import type { BinderLayout } from './CollectionBinderView';
import { SegmentedControl } from '../ui/SegmentedControl';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useMediaQuery } from '../../hooks/useMediaQuery';

export type CollectionViewMode = 'grid' | 'list' | 'binder' | 'checklist' | 'bySet';

/**
 * A binder page is three columns whatever the screen. Below `sm` that gives ~95px cards —
 * too small to recognise, and the page metaphor stops paying for itself. The option is hidden
 * there rather than offered and disappointing.
 */
const BINDER_MIN_WIDTH = '(min-width: 640px)';

/** From here the header has room for the five views side by side; below, they are in the menu. */
const ALL_VIEWS_MIN_WIDTH = '(min-width: 1400px)';

const BINDER_LAYOUTS: BinderLayout[] = ['3x3', '2x2'];

interface CollectionViewOptionsProps {
  viewMode: CollectionViewMode;
  setViewMode: (mode: CollectionViewMode) => void;
  binderLayout: BinderLayout;
  onBinderLayoutChange: (layout: BinderLayout) => void;
}

/**
 * View picker for the collection, built on the same button + portalled dropdown the deck tab
 * uses, so both tabs read as one system rather than two conventions. The card size is not
 * here: it sits in the filter row, as on the search tab.
 */
export function CollectionViewOptions({
  viewMode,
  setViewMode,
  binderLayout,
  onBinderLayoutChange
}: CollectionViewOptionsProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; right: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canUseBinder = useMediaQuery(BINDER_MIN_WIDTH);
  const showsAllViews = useMediaQuery(ALL_VIEWS_MIN_WIDTH);
  useEscapeKey(() => setIsOpen(false), isOpen);

  // Falling back rather than rendering three unreadable columns if the window shrinks.
  useLayoutEffect(() => {
    if (!canUseBinder && viewMode === 'binder') setViewMode('grid');
  }, [canUseBinder, viewMode, setViewMode]);

  // Portalled, so the dropdown is not clipped by the filter panel it sits inside.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const update = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (rect) setAnchor({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [isOpen]);

  const modes = (
    [
      { mode: 'grid', label: t('collection.viewGrid'), icon: LuGrid3X3 },
      { mode: 'list', label: t('collection.viewList'), icon: LuList },
      { mode: 'binder', label: t('collection.viewBinder'), icon: GrimoireIcon },
      { mode: 'checklist', label: t('collection.viewChecklist'), icon: LuSquareCheck },
      { mode: 'bySet', label: t('collection.viewBySet'), icon: LuFolderOpen }
    ] as const
  ).filter((entry) => entry.mode !== 'binder' || canUseBinder);

  const activeLabel = modes.find((entry) => entry.mode === viewMode)?.label ?? t('common.viewMode');

  if (showsAllViews) {
    return (
      <div className="flex items-center gap-2">
        {viewMode === 'binder' ? (
          <SegmentedControl
            ariaLabel={t('collection.binderLayout')}
            value={binderLayout}
            onChange={onBinderLayoutChange}
            options={BINDER_LAYOUTS.map((layout) => ({ value: layout, label: layout }))}
            optionClassName="min-h-9 px-3 text-sm"
          />
        ) : null}
        <SegmentedControl
          ariaLabel={t('common.viewMode')}
          value={viewMode}
          onChange={setViewMode}
          options={modes.map(({ mode, label, icon: Icon }) => ({
            value: mode,
            label: (
              <>
                <Icon aria-hidden="true" className="text-gilt max-2xl:hidden" /> {label}
              </>
            )
          }))}
          optionClassName="min-h-9 gap-1.5 px-3 text-sm"
        />
      </div>
    );
  }

  return (
    <div className="relative inline-block text-left">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className={`display-settings-btn ${isOpen ? 'display-settings-btn-active' : ''}`}
        title={t('common.viewMode')}
      >
        <LuSlidersHorizontal className="text-xs shrink-0 text-accent" />
        <span>{activeLabel}</span>
        <LuChevronDown
          className="text-xs shrink-0 opacity-70 transition-transform duration-200"
          style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}
          aria-hidden="true"
        />
      </button>

      {isOpen && anchor
        ? createPortal(
            <>
              {/* Backdrop click is a mouse-only convenience; Escape covers the keyboard. */}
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
                  <div className="grid grid-cols-2 gap-1.5">
                    {modes.map(({ mode, label, icon: Icon }) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setViewMode(mode);
                          setIsOpen(false);
                        }}
                        aria-pressed={viewMode === mode}
                        className={`option-toggle-btn ${viewMode === mode ? 'option-toggle-btn-active' : ''}`}
                        title={label}
                      >
                        <Icon className="text-sm" />
                        <span className="text-xs leading-none">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* The binder draws cards at a fixed, true-to-life size, so what varies is the
                    sheet: how many pockets a page holds. */}
                {viewMode === 'binder' ? (
                  <div className="space-y-2">
                    <span className="display-settings-section-label">{t('collection.binderLayout')}</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {BINDER_LAYOUTS.map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => onBinderLayoutChange(option)}
                          aria-pressed={binderLayout === option}
                          className={`option-toggle-btn-compact ${binderLayout === option ? 'option-toggle-btn-compact-active' : ''}`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </>,
            document.body
          )
        : null}
    </div>
  );
}

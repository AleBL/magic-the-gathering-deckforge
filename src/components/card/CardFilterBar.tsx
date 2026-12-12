import { Dispatch, SetStateAction } from 'react';
import { SearchFilters as SearchFiltersType } from '../../types';
import { useSearchFilters } from '../../hooks/useSearchFilters';
import { getSymbolUrl } from '../../utils/symbolHelper';

interface CardFilterBarProps {
  filters: SearchFiltersType;
  setFilters: Dispatch<SetStateAction<SearchFiltersType>>;
  /**
   * Full-text, two-column layout for the mobile filters sheet: colors on the
   * left and types on the right, each stacked vertically with their complete
   * localized name — neither a swatch letter nor a hover title works on
   * touch, and a horizontal scroll strip hides most types off-screen with no
   * hint that there's more to swipe to.
   */
  mobileLayout?: boolean;
}

export default function CardFilterBar({ filters, setFilters, mobileLayout = false }: CardFilterBarProps) {
  const { colors, types, toggleColor, toggleType } = useSearchFilters(filters, setFilters);

  // Mana symbols are the only coloured iconography in the app, and every pip shows its colour,
  // so each reads at a glance. Selection is the sea-green ring (desktop) or tint (sheet), which
  // reads without colour vision too.
  const pipClass = 'w-5 h-5 shrink-0 select-none';

  if (mobileLayout) {
    return (
      <div className="flex flex-row gap-3 py-2 w-full items-start">
        {/* Colors — left column */}
        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          {colors.map((color: { code: string; name: string }) => {
            const isActive = filters.colors.includes(color.code);
            return (
              <button
                key={color.code}
                type="button"
                onClick={() => toggleColor(color.code)}
                aria-pressed={isActive}
                className={`flex items-center gap-2 w-full min-h-11 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors duration-150 cursor-pointer border ${
                  isActive
                    ? 'bg-select-soft text-fg border-select'
                    : 'bg-surface-1 text-fg-secondary border-line hover:bg-surface-2'
                }`}
              >
                <img src={getSymbolUrl(`{${color.code}}`)} alt="" className={pipClass} />
                <span className="truncate">{color.name}</span>
              </button>
            );
          })}
        </div>

        {/* Divider */}
        <div className="w-px self-stretch bg-surface-3" />

        {/* Types — right column */}
        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          {types.map((type: { code: string; name: string }) => {
            const isActive = filters.types.includes(type.code);
            return (
              <button
                key={type.code}
                type="button"
                onClick={() => toggleType(type.code)}
                aria-pressed={isActive}
                className={`flex items-center w-full min-h-11 px-3 py-2 rounded-xl text-xs font-medium transition-colors duration-150 cursor-pointer truncate ${
                  isActive
                    ? 'bg-select-soft text-fg border border-select'
                    : 'bg-surface-1 text-fg-secondary border border-line hover:bg-surface-2'
                }`}
              >
                {type.name}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    // Side by side where the row is wide, so the colours don't waste the width beside them;
    // stacked where it is narrow. Measured on the row, not the window: the editor's search pane
    // is narrow on a wide window, and a viewport breakpoint squeezed the types into one column.
    <div className="flex flex-col @2xl:flex-row @2xl:items-start gap-2.5 @2xl:gap-4 py-1 sm:py-1.5 w-full">
      {/* Colors */}
      <div className="flex flex-wrap items-center gap-2 @2xl:shrink-0">
        {colors.map((color: { code: string; name: string }) => {
          const isActive = filters.colors.includes(color.code);
          return (
            <button
              key={color.code}
              type="button"
              onClick={() => toggleColor(color.code)}
              className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-150 ${
                isActive
                  ? 'bg-surface-1 ring-2 ring-select ring-offset-2 ring-offset-surface-0'
                  : 'bg-surface-1 border border-line hover:bg-surface-2'
              }`}
              title={color.name}
              aria-label={color.name}
              aria-pressed={isActive}
            >
              <img src={getSymbolUrl(`{${color.code}}`)} alt="" className={pipClass} />
            </button>
          );
        })}
      </div>

      {/* Divider between colors and types when they sit side by side. */}
      <div className="hidden @2xl:block w-px self-stretch bg-surface-3" />

      {/* Types — wrap onto multiple rows so every type stays visible instead of
          hiding behind an awkward horizontal scroll. */}
      <div className="flex flex-wrap items-center gap-2 @2xl:flex-1">
        {types.map((type: { code: string; name: string }) => {
          const isActive = filters.types.includes(type.code);
          return (
            <button
              key={type.code}
              onClick={() => toggleType(type.code)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                isActive
                  ? 'bg-select-soft border border-select text-fg'
                  : 'bg-surface-1 text-fg-secondary border border-line hover:bg-surface-2 hover:text-fg'
              }`}
            >
              {type.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

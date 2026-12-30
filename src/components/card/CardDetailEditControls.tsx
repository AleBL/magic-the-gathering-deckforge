import { useTranslation } from 'react-i18next';
import { LuMinus, LuPlus } from 'react-icons/lu';
import { PaletteIcon, RefreshIcon, TrashIcon } from '../icons';
import { Card } from '../../types/Card';

interface CardDetailEditControlsProps {
  isDeckCard: boolean;
  isEditMode: boolean;
  isToken: boolean;
  hidePrintsSidebar: boolean;
  copiesCount: number;
  hasArtChanged: boolean;
  prints: Card[];
  /** Set when the lookup failed, which is not the same as a card having one printing. */
  printsError?: string | null;
  showPrintsSidebar: boolean;
  setShowPrintsSidebar: React.Dispatch<React.SetStateAction<boolean>>;
  handleDecrementCopies: () => void;
  handleIncrementCopies: () => void;
  handleConfirmArtChange: () => void;
}

export function CardDetailEditControls({
  isDeckCard,
  isEditMode,
  isToken,
  hidePrintsSidebar,
  copiesCount,
  hasArtChanged,
  prints,
  printsError,
  showPrintsSidebar,
  setShowPrintsSidebar,
  handleDecrementCopies,
  handleIncrementCopies,
  handleConfirmArtChange
}: CardDetailEditControlsProps) {
  const { t } = useTranslation();

  if (!isDeckCard || !isEditMode) return null;

  return (
    <div className="border-t border-line pt-4 mt-auto space-y-4">
      <h3 className="font-semibold text-xs text-fg-muted flex items-center gap-2 select-none">
        <PaletteIcon className="text-accent" />
        <span>{t('cardDetails.copiesAndArt')}</span>
      </h3>

      <div className="bg-surface-1 border border-line rounded-xl p-3 flex flex-row items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="text-xs font-medium text-fg-muted">{t('cardDetails.inDeck')}</span>
            <span className="text-base font-semibold text-fg">
              {copiesCount} {copiesCount === 1 ? t('cardDetails.copyCountSingular') : t('cardDetails.copyCountPlural')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="stepper stepper-large">
            <button
              type="button"
              onClick={handleDecrementCopies}
              title={copiesCount === 1 ? t('cardDetails.remove') : t('cardDetails.removeCopy')}
              aria-label={copiesCount === 1 ? t('cardDetails.remove') : t('cardDetails.removeCopy')}
            >
              {copiesCount === 1 ? <TrashIcon aria-hidden="true" /> : <LuMinus aria-hidden="true" />}
            </button>
            <span>{copiesCount}</span>
            <button
              type="button"
              onClick={handleIncrementCopies}
              title={t('cardDetails.addCopy')}
              aria-label={t('cardDetails.addCopy')}
            >
              <LuPlus aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {!isToken && !hidePrintsSidebar && (
        <div className="flex flex-wrap gap-2.5">
          {/* Said here rather than in a toast: with the lookup failed there is no editions
              button, and an absent control looks like a card with a single printing. */}
          {printsError ? (
            <p className="w-full text-xs font-semibold text-warning">{t('common.printsLoadError')}</p>
          ) : null}
          {prints.length > 1 && (
            <button
              type="button"
              onClick={() => setShowPrintsSidebar((prev) => !prev)}
              className={`secondary-button text-xs py-2 px-3.5 flex-1 flex items-center justify-center gap-1.5 shadow-sm border border-line transition ${
                showPrintsSidebar ? 'bg-accent-soft text-accent border-line-strong' : ''
              }`}
            >
              <PaletteIcon className="text-xs shrink-0" />
              {t('cardDetails.showEditions')}
            </button>
          )}

          {hasArtChanged && (
            <button
              type="button"
              onClick={handleConfirmArtChange}
              className="success-button text-xs py-2 px-3.5 flex-1 flex items-center justify-center gap-1.5 shadow-md transition"
            >
              <RefreshIcon className="text-xs shrink-0 animate-spin-slow" />
              {t('cardDetails.updateArt')}
            </button>
          )}
        </div>
      )}

      {isToken && prints.length > 1 && !hidePrintsSidebar && (
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setShowPrintsSidebar((prev) => !prev)}
            className={`secondary-button text-xs py-2 px-3.5 flex-1 flex items-center justify-center gap-1.5 shadow-sm border border-line transition ${
              showPrintsSidebar ? 'bg-accent-soft text-accent border-line-strong' : ''
            }`}
          >
            <PaletteIcon className="text-xs shrink-0" />
            {t('cardDetails.changeArt')}
          </button>

          {hasArtChanged && (
            <button
              type="button"
              onClick={handleConfirmArtChange}
              className="success-button text-xs py-2 px-3.5 flex-1 flex items-center justify-center gap-1.5 shadow-md transition"
            >
              <RefreshIcon className="text-xs shrink-0 animate-spin-slow" />
              {t('cardDetails.updateArt')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

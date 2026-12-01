import { LuCircleCheck, LuLoaderCircle, LuTriangleAlert, LuX } from 'react-icons/lu';
import { useTranslation } from 'react-i18next';
import { ImportProgressData } from '../../services/deckImportService';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useSwipeToClose } from '../../hooks/useSwipeToClose';

interface DeckImportProgressModalProps {
  isOpen: boolean;
  progress: ImportProgressData;
  missingCards: string[];
  errorMsg: string | null;
  onClose: () => void;
  onFinish?: () => void;
}

export default function DeckImportProgressModal({
  isOpen,
  progress,
  missingCards,
  errorMsg,
  onClose,
  onFinish
}: DeckImportProgressModalProps) {
  const { t } = useTranslation();
  const dismissible = !progress.isImporting;
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  useEscapeKey(onClose, isOpen && dismissible);
  const { onTouchStart, onTouchMove, onTouchEnd, panelStyle } = useSwipeToClose<HTMLDivElement>(onClose);

  if (!isOpen) return null;

  const percentage = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;
  const isComplete = !progress.isImporting && !errorMsg;
  const hasMissing = missingCards.length > 0;
  // The last progress message is the one sent before the final batch ("Searching for cards
  // (0 of 11)"), so the finished state said it was still at zero beside a full bar.
  const statusLabel =
    isComplete && progress.total > 0
      ? t('deck.importFoundCards', { found: Math.max(progress.total - missingCards.length, 0), total: progress.total })
      : progress.message || t('common.loading');

  return (
    // Backdrop click is a mouse-only convenience; the close button provides the keyboard-equivalent action (when dismissible).
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className="modal-overlay modal-overlay-sheet z-[var(--z-overlay)]"
      onClick={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deck-import-progress-title"
        className="modal-container modal-container-small modal-sheet-panel sm:max-w-md overflow-y-auto p-6 animate-fadeIn"
        style={dismissible ? panelStyle : undefined}
        onTouchStart={dismissible ? onTouchStart : undefined}
        onTouchMove={dismissible ? onTouchMove : undefined}
        onTouchEnd={dismissible ? onTouchEnd : undefined}
      >
        {/* Grab handle: purely a visual affordance now — drag-to-close works
            from anywhere on the sheet (see useSwipeToClose), only while dismissible. */}
        {dismissible && (
          <div className="sm:hidden -mt-6 -mx-6 mb-4 flex justify-center pt-2.5 pb-1" aria-hidden="true">
            <div className="w-10 h-1.5 rounded-full bg-surface-3" />
          </div>
        )}
        <div className="flex justify-between items-center mb-6">
          <h2 id="deck-import-progress-title" className="text-xl font-semibold text-fg flex items-center gap-2">
            {progress.isImporting ? (
              <LuLoaderCircle className="animate-spin text-accent" />
            ) : errorMsg ? (
              <LuTriangleAlert className="text-danger" />
            ) : (
              <LuCircleCheck className="text-success" />
            )}
            {progress.isImporting
              ? t('deck.importingDeck')
              : errorMsg
                ? t('common.errorTitle')
                : t('deck.importComplete')}
          </h2>
          {!progress.isImporting && (
            <button
              type="button"
              onClick={onClose}
              className="text-fg-muted hover:text-fg transition-colors"
              aria-label={t('common.close')}
            >
              <LuX size={20} aria-hidden="true" />
            </button>
          )}
        </div>

        {errorMsg ? (
          <div className="p-4 bg-danger-soft text-danger rounded-xl mb-6">
            <p className="font-medium">{errorMsg}</p>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <div className="flex justify-between text-sm mb-2 font-medium text-fg-secondary">
                <span>{statusLabel}</span>
                <span>{percentage}%</span>
              </div>
              <div className="w-full bg-surface-3 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width,background-color] duration-300 ${isComplete ? 'bg-success' : 'bg-accent'}`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>

            {isComplete && hasMissing && (
              <div className="mb-6 animate-fadeIn">
                <div className="p-4 bg-warning-soft border border-warning/40 rounded-xl">
                  <h3 className="font-semibold text-warning flex items-center gap-2 mb-2">
                    <LuTriangleAlert />
                    {t('deck.importMissingCards')}
                  </h3>
                  <div className="max-h-40 overflow-y-auto custom-scrollbar pr-2">
                    <ul className="list-disc list-inside text-sm text-warning space-y-1">
                      {missingCards.map((name, i) => (
                        <li key={i}>{name}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="text-xs text-warning dark:text-warning mt-3 font-medium">
                    {t('deck.importMissingExplanation')}
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {!progress.isImporting && (
          <div className="flex justify-end mt-4">
            {/* The ordinary primary action: green is the status colour, and the check beside the
                title already says the import worked. */}
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onFinish && !errorMsg) onFinish();
              }}
              className={errorMsg ? 'secondary-button' : 'primary-button'}
            >
              {errorMsg ? t('common.close') : t('common.continue')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

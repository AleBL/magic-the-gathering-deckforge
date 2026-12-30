import { useTranslation } from 'react-i18next';
import { WaitingIcon } from '../icons';

/**
 * A real collection file is thousands of rows and the requests are deliberately paced, so the
 * import takes tens of seconds. Without this the app looked frozen: one disabled button and no
 * sign that anything was happening.
 */
export function CollectionImportProgress({ progress }: { progress: { done: number; total: number } | null }) {
  const { t } = useTranslation();
  return (
    <div className="modal-overlay" role="status" aria-live="polite">
      <div className="bg-surface-1 border border-line rounded-2xl shadow-2xl w-full max-w-sm p-6 flex flex-col items-center gap-3 text-center">
        <WaitingIcon className="text-3xl text-accent" />
        <h3 className="text-sm font-semibold text-fg">{t('collection.importingTitle')}</h3>
        {progress && progress.total > 0 ? (
          <>
            <p className="text-xs font-semibold text-fg-secondary tabular-nums">
              {t('collection.importingProgress', {
                done: progress.done,
                total: progress.total
              })}
            </p>
            <div className="w-full h-2 rounded-full bg-surface-3 overflow-hidden">
              <div
                className="h-full bg-accent transition-[width] duration-300"
                style={{
                  width: `${Math.round((progress.done / progress.total) * 100)}%`
                }}
              />
            </div>
          </>
        ) : (
          <p className="text-xs font-semibold text-fg-secondary">{t('collection.importing')}</p>
        )}
        <p className="text-xs text-fg-muted leading-snug">{t('collection.importingHint')}</p>
      </div>
    </div>
  );
}

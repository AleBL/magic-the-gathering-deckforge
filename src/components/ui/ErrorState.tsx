import { useTranslation } from 'react-i18next';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  /** A reassurance under the message, such as where the user's data still is. */
  note?: string;
  /** Further ways out beside the retry, quieter than it. */
  actions?: { label: string; onClick: () => void }[];
}

function ErrorState({ title, message, onRetry, retryLabel, note, actions }: ErrorStateProps) {
  const { t } = useTranslation();

  const displayTitle = title || t('common.somethingWentWrong');
  const displayRetryLabel = retryLabel || t('common.tryAgain');

  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 gap-4 animate-in fade-in duration-300">
      <div className="bg-danger-soft text-danger px-6 py-4 rounded-2xl border border-danger/40 shadow-sm text-center">
        <h3 className="font-semibold text-lg mb-2">{displayTitle}</h3>
        <p className="font-medium text-sm opacity-90">{message}</p>
      </div>
      {note ? <p className="max-w-md text-center text-sm text-fg-secondary">{note}</p> : null}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-6 py-2.5 bg-danger-soft text-danger rounded-xl font-semibold hover:bg-danger-soft transition-colors active:scale-95"
          >
            {displayRetryLabel}
          </button>
        )}
        {actions?.map((action) => (
          <button key={action.label} type="button" onClick={action.onClick} className="secondary-button px-4 py-2.5">
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default ErrorState;

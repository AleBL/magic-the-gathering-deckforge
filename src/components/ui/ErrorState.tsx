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

/**
 * Something that did not work, as a note on the page: what happened, why it matters, and the
 * ways on. It used to be a pink box headed "Error" with "Try again" in the same pink.
 */
function ErrorState({ title, message, onRetry, retryLabel, note, actions }: ErrorStateProps) {
  const { t } = useTranslation();

  const displayTitle = title || t('common.somethingWentWrong');
  const displayRetryLabel = retryLabel || t('common.tryAgain');

  return (
    <div className="state-note animate-fadeIn" role="alert">
      <h3 className="state-note-title">{displayTitle}</h3>
      <span className="state-note-rule" aria-hidden="true" />
      <p className="state-note-line">{message}</p>
      {note ? <p className="state-note-line text-fg-muted">{note}</p> : null}
      <div className="state-note-actions">
        {onRetry ? (
          <button type="button" onClick={onRetry} className="secondary-button">
            {displayRetryLabel}
          </button>
        ) : null}
        {actions?.map((action) => (
          <button key={action.label} type="button" onClick={action.onClick} className="secondary-button">
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default ErrorState;

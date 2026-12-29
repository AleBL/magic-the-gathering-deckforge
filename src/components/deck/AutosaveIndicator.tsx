import { useTranslation } from 'react-i18next';
import { LuCheck, LuCircleDashed } from 'react-icons/lu';
import { AlertIcon } from '../icons';
import { useAutosaveStatus } from '../../store/deckAutosave';

/**
 * Where the Save button used to be: says whether the deck being edited has reached storage.
 * Static icons on purpose: a write lands half a second after each change, and a spinner
 * flickering on every add would be noise.
 */
export function AutosaveIndicator() {
  const { t } = useTranslation();
  const status = useAutosaveStatus((state) => state.status);

  const icon =
    status === 'error' ? (
      <AlertIcon aria-hidden="true" />
    ) : status === 'saving' ? (
      <LuCircleDashed aria-hidden="true" />
    ) : (
      <LuCheck className="check-drawn" aria-hidden="true" />
    );

  return (
    <span
      role="status"
      title={status === 'saved' ? t('deck.autosaveHint') : undefined}
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 whitespace-nowrap ${status === 'error' ? 'text-danger' : 'text-fg-muted'}`}
    >
      {icon}
      <span className={status === 'error' ? undefined : 'text-sm max-sm:sr-only'}>
        {status === 'error'
          ? t('deck.autosaveError')
          : status === 'saving'
            ? t('deck.autosaveSaving')
            : t('deck.autosaveSaved')}
      </span>
    </span>
  );
}

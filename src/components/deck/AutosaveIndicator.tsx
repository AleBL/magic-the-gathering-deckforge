import { useTranslation } from 'react-i18next';
import { LuCheck, LuCircleAlert, LuCircleDashed } from 'react-icons/lu';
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
      <LuCircleAlert aria-hidden="true" />
    ) : status === 'saving' ? (
      <LuCircleDashed aria-hidden="true" />
    ) : (
      <LuCheck aria-hidden="true" />
    );
  const label =
    status === 'error'
      ? t('deck.autosaveError')
      : status === 'saving'
        ? t('deck.autosaveSaving')
        : t('deck.autosaveSaved');

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs ${status === 'error' ? 'text-danger' : 'text-fg-muted'}`}
    >
      {icon}
      {label}
    </span>
  );
}

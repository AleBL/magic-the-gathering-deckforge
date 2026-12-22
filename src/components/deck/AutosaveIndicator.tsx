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

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 whitespace-nowrap ${status === 'error' ? 'text-danger' : 'text-fg-muted'}`}
    >
      {icon}
      {/* No word for the half second a save takes: "Saving…" wrapped the line and moved the list. */}
      <span className={status === 'saving' ? 'invisible' : undefined}>
        {status === 'error' ? t('deck.autosaveError') : t('deck.autosaveSaved')}
      </span>
    </span>
  );
}

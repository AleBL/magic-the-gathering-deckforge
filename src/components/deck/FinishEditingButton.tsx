import { useTranslation } from 'react-i18next';
import { LuCheck } from 'react-icons/lu';
import { dispatchPendingAction } from '../../hooks/usePendingAction';

/** Leaves the editor. The deck is already saved, so nothing is asked. */
export function FinishEditingButton({ className }: { className: string }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={() => dispatchPendingAction('finish-editing')}
      // Gilt, not vermilion: the search's Search is the screen's one action button.
      className={`secondary-button finish-editing-button text-xs py-1.5 px-3 ${className}`}
    >
      <LuCheck className="text-xs shrink-0" aria-hidden="true" />
      {t('deck.finishEditing')}
    </button>
  );
}

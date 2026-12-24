import { useTranslation } from 'react-i18next';
import { LuShieldAlert } from 'react-icons/lu';
import { useProfileBackup } from '../../hooks/useProfileBackup';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { useBackupRecord } from '../../store/useBackupRecord';
import { formatDay } from '../../utils/numberFormat';

const MANY_CHANGES = 10;
/** Without any backup, losing a few decks is already losing everything. */
const FEW_DECKS = 3;

/** One line on the decks' opening page once enough would be lost. It never blocks anything. */
export function BackupReminder() {
  const { t, i18n } = useTranslation();
  const { last, snoozedUntil, snooze } = useBackupRecord();
  const changed = useUnsavedChanges(last);
  const { exportBackup, isWorking } = useProfileBackup();

  if (!changed || (snoozedUntil ?? '') > new Date().toISOString()) return null;
  const isWorthIt = changed.decks + changed.cards >= MANY_CHANGES || (!last && changed.decks >= FEW_DECKS);
  if (!isWorthIt) return null;

  const what = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format([
    ...(changed.decks > 0 ? [t('backup.changedDecks', { count: changed.decks })] : []),
    ...(changed.cards > 0 ? [t('backup.changedCards', { count: changed.cards })] : [])
  ]);

  return (
    <div className="backup-reminder">
      <LuShieldAlert aria-hidden="true" />
      <p>
        <strong>{last ? t('backup.lastOn', { date: formatDay(last) }) : t('backup.never')}</strong>{' '}
        {t('backup.onlyHere', { what })}
      </p>
      <button type="button" className="secondary-button" onClick={() => void exportBackup()} disabled={isWorking}>
        {t('backup.saveNow')}
      </button>
      <button type="button" className="backup-later" onClick={snooze}>
        {t('backup.later')}
      </button>
    </div>
  );
}

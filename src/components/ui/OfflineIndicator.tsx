import { useTranslation } from 'react-i18next';
import { SnuffedIcon } from '../icons';

/**
 * A small seal on the desk beside the settings while the network is away. It used to be a
 * yellow band across the top of the app, an alarm for an app that works offline by design.
 */
function OfflineIndicator() {
  const { t } = useTranslation();

  return (
    <span className="offline-seal" role="status" aria-live="polite" title={t('common.offlineSealHint')}>
      <SnuffedIcon className="shrink-0" aria-hidden="true" />
      <span className="offline-seal-words">{t('common.offlineIndicator')}</span>
    </span>
  );
}

export default OfflineIndicator;

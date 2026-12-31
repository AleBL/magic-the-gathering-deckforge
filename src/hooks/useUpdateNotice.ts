import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { LATEST_RELEASE_PAGE } from '../constants';
import { STORAGE_KEYS, readStored, writeStored } from '../constants/storage';
import { useAppUpdate } from '../store/useAppUpdate';
import { ShowToastFn } from '../types/Toast';

/** Says once that a newer desktop version is out; after that only the menu offers it. */
export function useUpdateNotice(showToast: ShowToastFn) {
  const { t } = useTranslation();
  const { newer, check } = useAppUpdate();

  useEffect(() => {
    void check();
  }, [check]);

  useEffect(() => {
    if (!newer || readStored(STORAGE_KEYS.updateAnnounced) === newer) return;
    writeStored(STORAGE_KEYS.updateAnnounced, newer);
    showToast(t('common.newVersion', { version: newer }), 'info', {
      label: t('common.download'),
      onClick: () => window.open(LATEST_RELEASE_PAGE, '_blank', 'noopener')
    });
  }, [newer, showToast, t]);
}

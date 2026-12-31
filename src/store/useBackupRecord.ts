import { create } from 'zustand';
import { STORAGE_KEYS, readStored, writeStored } from '../constants/storage';

const SNOOZE_DAYS = 7;

interface BackupRecordState {
  /** When this device last saved a backup, as an ISO date. */
  last: string | null;
  /** Until when the reminder stays quiet. */
  snoozedUntil: string | null;
  recordBackup: (at?: string) => void;
  snooze: () => void;
}

/** Shared so the reminder and the settings menu change the moment a backup is saved. */
export const useBackupRecord = create<BackupRecordState>((set) => ({
  last: readStored(STORAGE_KEYS.lastBackup),
  snoozedUntil: readStored(STORAGE_KEYS.backupSnooze),
  recordBackup: (at = new Date().toISOString()) => {
    writeStored(STORAGE_KEYS.lastBackup, at);
    set({ last: at });
  },
  snooze: () => {
    const until = new Date(Date.now() + SNOOZE_DAYS * 24 * 60 * 60 * 1000).toISOString();
    writeStored(STORAGE_KEYS.backupSnooze, until);
    set({ snoozedUntil: until });
  }
}));

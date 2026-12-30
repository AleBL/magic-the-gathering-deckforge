import { create } from 'zustand';
import { STORAGE_KEYS } from '../constants/storage';

const SNOOZE_DAYS = 7;

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore persistence failures (e.g. private mode); in-memory state still updates.
  }
};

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
  last: read(STORAGE_KEYS.lastBackup),
  snoozedUntil: read(STORAGE_KEYS.backupSnooze),
  recordBackup: (at = new Date().toISOString()) => {
    write(STORAGE_KEYS.lastBackup, at);
    set({ last: at });
  },
  snooze: () => {
    const until = new Date(Date.now() + SNOOZE_DAYS * 24 * 60 * 60 * 1000).toISOString();
    write(STORAGE_KEYS.backupSnooze, until);
    set({ snoozedUntil: until });
  }
}));

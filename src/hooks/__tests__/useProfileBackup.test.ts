import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import i18n from '../../plugins/i18n';
import { ProfileBackup } from '../../services/profileBackup';
import { useBackupRecord } from '../../store/useBackupRecord';

/** The file's own rules are covered beside the service; here, what the reader is told and when the disk is touched. */

const calls = vi.hoisted((): string[] => []);
const createProfileBackup = vi.hoisted(() => vi.fn());
const restoreProfileBackup = vi.hoisted(() => vi.fn());
const downloadAsText = vi.hoisted(() => vi.fn());
const dispatchToast = vi.hoisted(() => vi.fn());
const requestPersistence = vi.hoisted(() => vi.fn());

vi.mock('../../db/database', () => ({ db: {} }));
vi.mock('../../services/profileBackup', async (importActual) => ({
  ...(await importActual<object>()),
  createProfileBackup,
  restoreProfileBackup
}));
vi.mock('../../services/fileDownload', () => ({ downloadAsText }));
vi.mock('../../services/storagePersistence', () => ({
  readStorageStatus: async () => ({ persisted: false, usedBytes: 1, quotaBytes: 2 }),
  requestPersistence
}));
vi.mock('../../store/deckAutosave', () => ({
  flushDeckWrite: async () => {
    calls.push('flush');
  }
}));
vi.mock('../../utils/toastHelper', () => ({ dispatchToast }));
vi.mock('../../utils/logger', () => ({ logger: { error: vi.fn() } }));

const { parseProfileBackup, serializeProfileBackup } = await import('../../services/profileBackup');
const { useProfileBackup } = await import('../useProfileBackup');

const backup: ProfileBackup = {
  format: 'mtg-deckforge-backup',
  version: 2,
  exportedAt: '2026-03-04T10:00:00.000Z',
  decks: [],
  collection: [],
  deckVersions: [],
  matches: [],
  settings: {}
};

const mount = async () => {
  const { result } = renderHook(() => useProfileBackup());
  await act(async () => {});
  return result;
};

beforeEach(async () => {
  vi.clearAllMocks();
  calls.length = 0;
  await i18n.changeLanguage('en');
  useBackupRecord.setState({ last: null });
  createProfileBackup.mockImplementation(async () => {
    calls.push('read');
    return backup;
  });
  restoreProfileBackup.mockImplementation(async () => {
    calls.push('restore');
    return { decks: 3, collection: 7, deckVersions: 0, matches: 0, lostSettings: 0 };
  });
});

describe('useProfileBackup export', () => {
  it('saves the edit still waiting, then a file that can be read back', async () => {
    const result = await mount();
    await act(() => result.current.exportBackup());

    expect(calls).toEqual(['flush', 'read']);
    const [content, name] = downloadAsText.mock.calls[0];
    expect(parseProfileBackup(content)).toEqual(backup);
    expect(name).toMatch(/^deckforge-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(useBackupRecord.getState().last).toBe(backup.exportedAt);
    expect(dispatchToast).toHaveBeenCalledWith('Backup saved');
  });

  it('does not count a backup that failed', async () => {
    createProfileBackup.mockRejectedValue(new Error('closed'));
    const result = await mount();
    await act(() => result.current.exportBackup());

    expect(downloadAsText).not.toHaveBeenCalled();
    expect(useBackupRecord.getState().last).toBeNull();
    expect(dispatchToast).toHaveBeenCalledWith('Could not create the backup', 'error');
    expect(result.current.isWorking).toBe(false);
  });
});

describe('useProfileBackup reading a file', () => {
  const read = async (file: File) => {
    const result = await mount();
    let found: ProfileBackup | null = null;
    await act(async () => {
      found = await result.current.readBackupFile(file);
    });
    return found;
  };

  it('hands over a valid backup without writing anything', async () => {
    expect(await read(new File([serializeProfileBackup(backup)], 'backup.json'))).toEqual(backup);
    expect(restoreProfileBackup).not.toHaveBeenCalled();
    expect(dispatchToast).not.toHaveBeenCalled();
  });

  it.each([
    ['another file', new File(['{"decks":[]}'], 'other.json')],
    ['a file the browser cannot read', { text: () => Promise.reject(new Error('gone')) } as unknown as File]
  ])('refuses %s and says so', async (_label, file) => {
    expect(await read(file)).toBeNull();
    expect(dispatchToast).toHaveBeenCalledWith('That is not a Deck Forge backup file', 'error');
  });
});

describe('useProfileBackup restore', () => {
  const restore = async (mode: 'merge' | 'replace') => {
    const result = await mount();
    let isDone: boolean | undefined;
    await act(async () => {
      isDone = await result.current.restoreBackup(backup, mode);
    });
    return { isDone, result };
  };

  it('saves the edit still waiting before it writes, and says what came back', async () => {
    const { isDone } = await restore('merge');
    expect(calls).toEqual(['flush', 'restore']);
    expect(restoreProfileBackup).toHaveBeenCalledWith(backup, 'merge');
    expect(dispatchToast).toHaveBeenCalledWith('Restored 3 decks and 7 collection entries');
    expect(isDone).toBe(true);
  });

  // After a merge the profile holds more than the file, so the reminder must go on counting.
  it.each([
    ['replace', backup.exportedAt],
    ['merge', null]
  ] as const)('after a %s the last backup is %s', async (mode, last) => {
    await restore(mode);
    expect(useBackupRecord.getState().last).toBe(last);
  });

  it('says that the preferences did not fit, not that nothing was restored', async () => {
    restoreProfileBackup.mockResolvedValue({ decks: 3, collection: 7, deckVersions: 0, matches: 0, lostSettings: 2 });
    const { isDone } = await restore('replace');
    expect(dispatchToast).toHaveBeenCalledExactlyOnceWith(
      'Restored 3 decks and 7 collection entries, but not all your preferences: this browser is out of space',
      'warning'
    );
    expect(isDone).toBe(true);
  });

  it('reports a failure and frees the buttons', async () => {
    restoreProfileBackup.mockRejectedValue(new Error('write failed'));
    const { isDone, result } = await restore('replace');
    expect(isDone).toBe(false);
    expect(dispatchToast).toHaveBeenCalledWith('Nothing was restored: your data is unchanged', 'error');
    expect(useBackupRecord.getState().last).toBeNull();
    expect(result.current.isWorking).toBe(false);
  });
});

describe('useProfileBackup protected storage', () => {
  it.each([
    [true, 'The browser will keep your data', 'success'],
    [false, 'The browser declined. Export a backup instead.', 'info'],
    [null, 'This browser does not support protected storage', 'info']
  ])('answers %s with its own notice', async (granted, message, variant) => {
    requestPersistence.mockResolvedValue(granted);
    const result = await mount();
    await act(() => result.current.enablePersistence());
    expect(dispatchToast).toHaveBeenCalledWith(message, variant);
  });
});

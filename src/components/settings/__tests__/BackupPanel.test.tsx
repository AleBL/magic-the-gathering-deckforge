import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';

const hook = vi.hoisted(() => ({
  status: { persisted: true as boolean | null, usedBytes: 5 * 1024 * 1024, quotaBytes: 2 * 1024 ** 3 },
  isWorking: false,
  exportBackup: vi.fn(),
  readBackupFile: vi.fn(),
  restoreBackup: vi.fn(),
  enablePersistence: vi.fn()
}));
vi.mock('../../../hooks/useProfileBackup', () => ({ useProfileBackup: () => hook }));

const { default: BackupPanel } = await import('../BackupPanel');

const backup = { exportedAt: '2026-03-04T10:00:00.000Z', decks: [{}, {}], collection: [{}] };
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

const show = async () => {
  const { container } = render(<BackupPanel />);
  const choose = () =>
    userEvent.upload(container.querySelector<HTMLInputElement>('input[type="file"]')!, new File(['{}'], 'backup.json'));
  await choose();
  return choose;
};

beforeEach(async () => {
  vi.clearAllMocks();
  await i18n.changeLanguage('en');
  hook.readBackupFile.mockResolvedValue(backup);
  hook.restoreBackup.mockResolvedValue(true);
});

describe('BackupPanel', () => {
  it('says what the file holds and writes nothing until asked', async () => {
    await show();
    expect(screen.getByText(/2 decks, 1 collection entries/)).toBeVisible();
    expect(hook.restoreBackup).not.toHaveBeenCalled();
  });

  it('offers nothing to restore from a file that was refused', async () => {
    hook.readBackupFile.mockResolvedValue(null);
    await show();
    expect(screen.queryByRole('button', { name: 'Add to what I have' })).toBeNull();
  });

  it('adds the file to the profile in one press, then puts it away', async () => {
    await show();
    await press('Add to what I have');
    expect(hook.restoreBackup).toHaveBeenCalledExactlyOnceWith(backup, 'merge');
    expect(screen.queryByRole('button', { name: 'Add to what I have' })).toBeNull();
  });

  it('replaces only after a second press', async () => {
    await show();
    await press('Replace everything');
    expect(hook.restoreBackup).not.toHaveBeenCalled();
    await press('Yes, delete and replace');
    expect(hook.restoreBackup).toHaveBeenCalledExactlyOnceWith(backup, 'replace');
  });

  it('asks again when another file is chosen', async () => {
    const choose = await show();
    await press('Replace everything');
    await choose();
    expect(screen.queryByRole('button', { name: 'Yes, delete and replace' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Replace everything' })).toBeVisible();
  });

  it('keeps the file at hand when the restore fails', async () => {
    hook.restoreBackup.mockResolvedValue(false);
    await show();
    await press('Add to what I have');
    expect(screen.getByRole('button', { name: 'Add to what I have' })).toBeVisible();
  });

  it('writes the storage used in units people read', async () => {
    await show();
    expect(screen.getByText('5.0 MB / 2.0 GB')).toBeVisible();
  });
});

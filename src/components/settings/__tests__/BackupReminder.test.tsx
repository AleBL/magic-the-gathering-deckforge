import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import { useBackupRecord } from '../../../store/useBackupRecord';

const changes = vi.hoisted(() => ({ decks: 0, cards: 0 }));
const exportBackup = vi.hoisted(() => vi.fn());
vi.mock('../../../hooks/useUnsavedChanges', () => ({ useUnsavedChanges: () => ({ ...changes }) }));
vi.mock('../../../hooks/useProfileBackup', () => ({ useProfileBackup: () => ({ exportBackup, isWorking: false }) }));

const { BackupReminder } = await import('../BackupReminder');

const show = (decks: number, cards: number, last: string | null) => {
  Object.assign(changes, { decks, cards });
  useBackupRecord.setState({ last, snoozedUntil: null });
  return render(<BackupReminder />);
};

describe('BackupReminder', () => {
  beforeEach(() => {
    localStorage.clear();
    exportBackup.mockClear();
  });

  it('stays quiet while little would be lost', () => {
    expect(show(2, 0, null).container).toBeEmptyDOMElement();
    expect(show(4, 5, '2026-12-01T00:00:00.000Z').container).toBeEmptyDOMElement();
  });

  it('speaks sooner to someone who never saved a backup', () => {
    show(3, 0, null);
    expect(screen.getByText(i18n.t('backup.never'))).toBeInTheDocument();
  });

  it('names what only this device has, and saves it from there', async () => {
    show(1, 12, '2026-12-01T00:00:00.000Z');
    expect(screen.getByText(new RegExp(i18n.t('backup.changedCards', { count: 12 })))).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: i18n.t('backup.saveNow') }));
    expect(exportBackup).toHaveBeenCalledTimes(1);
  });

  it('goes away for a week on "later"', async () => {
    const { container } = show(5, 5, null);
    await userEvent.click(screen.getByRole('button', { name: i18n.t('backup.later') }));
    expect(container).toBeEmptyDOMElement();
    const days = (Date.parse(useBackupRecord.getState().snoozedUntil!) - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.9);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearLatestSetCache, fetchLatestSetCode } from '../latestSet';

const sets = [
  { code: 'old', set_type: 'expansion', released_at: '2026-06-26' },
  { code: 'new', set_type: 'expansion', released_at: '2026-11-13' },
  { code: 'soon', set_type: 'expansion', released_at: '2027-01-20' },
  { code: 'cmd', set_type: 'commander', released_at: '2026-12-01' },
  { code: 'arena', set_type: 'expansion', released_at: '2026-12-05', digital: true }
];

describe('fetchLatestSetCode', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    clearLatestSetCache();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  // Scryfall lists sets before they come out, and commander decks and digital sets beside the
  // main ones: the newest is the latest paper expansion or core set already released.
  it('picks the newest paper main set already released, and asks once', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: sets }) });
    const today = new Date('2026-12-12T12:00:00Z');

    expect(await fetchLatestSetCode(today)).toBe('new');
    expect(await fetchLatestSetCode(today)).toBe('new');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('answers null when Scryfall cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    expect(await fetchLatestSetCode()).toBeNull();
  });
});

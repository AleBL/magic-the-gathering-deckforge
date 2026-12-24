import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSetChecklistCache, fetchSetCards } from '../setChecklist';

describe('fetchSetCards', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    clearSetChecklistCache();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  // A set runs to several pages of 175; the checklist needs all of them, and asks once.
  it('follows every page of the set and asks once', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: [{ id: 'a' }, { id: 'b' }], has_more: true, next_page: 'https://next' })
      })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ data: [{ id: 'c' }], has_more: false }) });

    const cards = await fetchSetCards('2xm');
    expect(cards?.map((card) => card.id)).toEqual(['a', 'b', 'c']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toContain('e%3A2xm');

    await fetchSetCards('2xm');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('answers null when Scryfall cannot be reached or refuses', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    expect(await fetchSetCards('one')).toBeNull();

    fetchMock.mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({}) });
    expect(await fetchSetCards('two')).toBeNull();
  });
});

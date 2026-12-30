import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAppUpdate } from '../useAppUpdate';

vi.mock('../../constants', () => ({ APP_VERSION: '0.12.0' }));

const fetchMock = vi.fn();
const published = (body: object, status = 200) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

const newerFound = async () => {
  await useAppUpdate.getState().check();
  return useAppUpdate.getState().newer;
};

describe('useAppUpdate', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    useAppUpdate.setState({ newer: null });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('location', { protocol: 'file:' });
  });

  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['v0.12.1', '0.12.1'],
    ['v0.13.0', '0.13.0'],
    ['v1.0.0', '1.0.0'],
    ['v0.12.0', null],
    // Read as text, 9 would come after 12.
    ['v0.9.6', null],
    ['nightly', null]
  ])('with %s published, offers %s', async (tag, expected) => {
    published({ tag_name: tag });
    expect(await newerFound()).toBe(expected);
  });

  it('stays quiet when GitHub refuses or cannot be reached', async () => {
    published({ message: 'API rate limit exceeded' }, 403);
    expect(await newerFound()).toBeNull();
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await newerFound()).toBeNull();
  });

  it('asks nothing in a browser, which always opens the published version', async () => {
    vi.stubGlobal('location', { protocol: 'https:' });
    expect(await newerFound()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

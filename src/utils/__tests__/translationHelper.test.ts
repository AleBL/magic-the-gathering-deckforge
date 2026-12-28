import { afterEach, describe, expect, it, vi } from 'vitest';
import { localizePrintings, translateCards } from '../translationHelper';
import { makeCard } from '../../test/factories';

const okResponse = (data: unknown) => ({ ok: true, json: async () => ({ data }) }) as unknown as Response;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('translateCards', () => {
  it('returns an empty array without hitting the network for an empty deck', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(translateCards([], 'pt')).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('replaces a card with its translated counterpart by oracle_id', async () => {
    const original = makeCard({
      oracle_id: 'o1',
      name: 'Forest',
      printed_name: 'Forest',
      image_uris: { small: '', normal: 'https://img/en.png', large: '', png: '' }
    });
    const translated = {
      oracle_id: 'o1',
      name: 'Forest',
      printed_name: 'Floresta',
      image_uris: { small: '', normal: 'https://img/pt.png', large: '', png: '' },
      multiverse_ids: [123]
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => okResponse([translated]))
    );

    const [result] = await translateCards([original], 'pt');

    expect(result.printed_name).toBe('Floresta');
    expect(result.image_uris?.gatherer).toContain('multiverseid=123');
  });

  it('falls back to the original cards when the request fails', async () => {
    const original = makeCard({ oracle_id: 'o1', name: 'Forest', printed_name: 'Forest' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network down');
      })
    );

    const [result] = await translateCards([original], 'pt');

    expect(result.printed_name).toBe('Forest');
  });
});

describe('localizePrintings', () => {
  const image_uris = { small: '', normal: 'https://img/x.png', large: '', png: '' };
  const asked = makeCard({
    oracle_id: 'o1',
    name: 'Bolt',
    printed_name: undefined,
    set: '2x2',
    collector_number: '117'
  });
  const elsewhere = { ...asked, set: 'clb', collector_number: '187', printed_name: 'Raio', lang: 'pt' };

  it('takes the asked printing in the language of the reader', async () => {
    const own = { ...asked, printed_name: 'Raio', image_uris };
    const fetchMock = vi.fn(async () => okResponse([own]));
    vi.stubGlobal('fetch', fetchMock);

    const [result] = await localizePrintings([asked], [elsewhere], () => true, 'pt-BR');

    expect(decodeURIComponent(String(fetchMock.mock.calls[0]))).toContain('(e:2x2 cn:"117")');
    expect(result).toMatchObject({ set: '2x2', collector_number: '117', printed_name: 'Raio' });
  });

  it('keeps the asked printing, with the translated name, when that language has none', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => okResponse([]))
    );
    const [result] = await localizePrintings([asked], [elsewhere], () => true, 'pt');
    expect(result).toMatchObject({ set: '2x2', collector_number: '117', printed_name: 'Raio' });
  });

  it('leaves a card listed by name alone, without a request', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(localizePrintings([asked], [elsewhere], () => false, 'pt')).resolves.toEqual([elsewhere]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

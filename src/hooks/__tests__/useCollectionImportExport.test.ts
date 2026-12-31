import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import i18n from '../../plugins/i18n';
import { CollectionEntry } from '../../types/Collection';
import { ResolvedCollectionCsv } from '../../services/collectionCsv';
import { makeCard } from '../../test/factories';

/** The parsing and the lookups are covered beside the service; here, what is written and what the reader is told. */

const resolveCollectionCsvRows = vi.hoisted(() => vi.fn());
const mergeEntries = vi.hoisted(() => vi.fn());
const downloadAsText = vi.hoisted(() => vi.fn());
const dispatchToast = vi.hoisted(() => vi.fn());

vi.mock('../../services/collectionCsv', async (importActual) => ({
  ...(await importActual<object>()),
  resolveCollectionCsvRows
}));
vi.mock('../../services/collectionService', () => ({ mergeEntries }));
vi.mock('../../services/fileDownload', () => ({ downloadAsText }));
vi.mock('../../utils/toastHelper', () => ({ dispatchToast }));
vi.mock('../../utils/logger', () => ({ logger: { error: vi.fn() } }));

const { parseCollectionCsv } = await import('../../services/collectionCsv');
const { useCollectionImportExport } = await import('../useCollectionImportExport');

const anEntry = (id: string, set = 'KHM', collector_number = '168a'): CollectionEntry => ({
  id,
  oracleId: `oracle-${id}`,
  name: `Card ${id}`,
  set,
  rarity: 'common',
  quantity: 2,
  wishlist: false,
  card: makeCard({ id, name: `Card ${id}`, set, collector_number }),
  updatedAt: '2026-01-01T00:00:00.000Z'
});

const FILE = new File(['Name,Set,Collector Number,Quantity\nLightning Bolt,lea,161,4\n'], 'collection.csv');

const outcome = (overrides: Partial<ResolvedCollectionCsv>) =>
  resolveCollectionCsvRows.mockResolvedValue({
    entries: [],
    missing: [],
    skipped: 0,
    unreached: 0,
    failure: null,
    ...overrides
  });

const importFile = async (file = FILE, owned: CollectionEntry[] = []) => {
  const { result } = renderHook(() => useCollectionImportExport(owned));
  await act(() => result.current.importCsv(file));
  return result;
};

beforeEach(async () => {
  vi.clearAllMocks();
  await i18n.changeLanguage('en');
  mergeEntries.mockResolvedValue(undefined);
});

describe('useCollectionImportExport import', () => {
  it('adds what was found and says how much', async () => {
    const found = [anEntry('a'), anEntry('b')];
    outcome({ entries: found });
    const result = await importFile();

    expect(resolveCollectionCsvRows.mock.calls[0][0]).toMatchObject([
      { name: 'Lightning Bolt', set: 'lea', collectorNumber: '161', quantity: 4 }
    ]);
    expect(mergeEntries).toHaveBeenCalledExactlyOnceWith(found);
    expect(dispatchToast).toHaveBeenCalledWith('2 cards imported into your collection', 'success');
    expect(result.current).toMatchObject({ isImporting: false, importProgress: null });
  });

  // Quantities are summed, so asking again for a printing already held would double it.
  it('names the printings already owned, whatever their letter case', async () => {
    outcome({ skipped: 1 });
    await importFile(FILE, [anEntry('a'), { ...anEntry('b'), card: makeCard({ id: 'b' }) }]);
    const { known } = resolveCollectionCsvRows.mock.calls[0][1];
    expect([...known.ids]).toEqual(['a', 'b']);
    expect([...known.setNumbers]).toEqual(['khm|168a']);
  });

  it.each<[string, Partial<ResolvedCollectionCsv>, string, string | undefined]>([
    [
      'some rows were already owned',
      { entries: [anEntry('a')], skipped: 3 },
      '1 cards imported into your collection 3 were already',
      'success'
    ],
    ['every row was already owned', { skipped: 5 }, 'Nothing to do: all 5 rows', 'info'],
    [
      'some names were not found',
      { entries: [anEntry('a')], missing: ['Bolt', 'Opt'] },
      '2 could not be found',
      undefined
    ],
    ['no name was found', { missing: ['Bolt'] }, 'Failed to import the collection', 'error'],
    [
      'the run stopped half way',
      { entries: [anEntry('a')], unreached: 75, failure: new Error('ScryfallOffline') },
      '75',
      'warning'
    ],
    [
      'it never reached Scryfall',
      { unreached: 4, failure: new Error('ScryfallOffline') },
      'Scryfall is unavailable',
      'error'
    ],
    [
      'Scryfall asked to slow down',
      { unreached: 4, failure: new Error('ScryfallRateLimited') },
      'Scryfall asked for fewer',
      'error'
    ],
    [
      'the lookup failed',
      { unreached: 4, failure: new Error('Scryfall API error') },
      'Failed to import the collection',
      'error'
    ]
  ])('tells when %s', async (_label, result, message, variant) => {
    outcome(result);
    await importFile();
    const [text, kind] = dispatchToast.mock.calls[0];
    expect(dispatchToast).toHaveBeenCalledOnce();
    expect(text).toContain(message);
    expect(kind).toBe(variant);
    expect(mergeEntries).toHaveBeenCalledTimes(result.entries ? 1 : 0);
  });

  it('asks Scryfall nothing for a file with no cards', async () => {
    await importFile(new File(['\n'], 'empty.csv'));
    expect(resolveCollectionCsvRows).not.toHaveBeenCalled();
    expect(dispatchToast).toHaveBeenCalledWith('No cards found in that file', 'warning');
  });

  it('never announces cards that could not be written', async () => {
    outcome({ entries: [anEntry('a')] });
    mergeEntries.mockRejectedValue(new Error('disk full'));
    const result = await importFile();
    expect(dispatchToast).toHaveBeenCalledExactlyOnceWith(
      'Failed to import the collection. Please check the file.',
      'error'
    );
    expect(result.current.isImporting).toBe(false);
  });
});

describe('useCollectionImportExport export', () => {
  const save = (entries: CollectionEntry[]) => {
    const { result } = renderHook(() => useCollectionImportExport(entries));
    act(() => result.current.exportCsv());
  };

  it('saves a file that the import reads back', () => {
    save([anEntry('a')]);
    const [content, name] = downloadAsText.mock.calls[0];
    expect(name).toMatch(/^collection-\d+\.csv$/);
    expect(parseCollectionCsv(content)).toEqual([
      { name: 'Card a', set: 'KHM', collectorNumber: '168a', quantity: 2, wishlist: false, scryfallId: 'a' }
    ]);
  });

  it('saves no file of an empty collection', () => {
    save([]);
    expect(downloadAsText).not.toHaveBeenCalled();
  });
});

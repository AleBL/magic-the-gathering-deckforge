import { expect, test, stubCard, mockScryfall } from './fixtures';
import { ownFromSheet, seedDecks } from './seed';

/** The totals strip used to print the owned value on both tabs; these pin the two apart. */
test.describe('collection tab', () => {
  test.beforeEach(async ({ appPage }) => {
    await mockScryfall(appPage, [
      stubCard({ name: 'Lightning Bolt', id: 'bolt' }),
      stubCard({ name: 'Counterspell', id: 'counterspell' })
    ]);
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('a');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeVisible();
  });

  test('reports owned value and wishlist value as different figures', async ({ appPage }) => {
    // One card owned, a different one wanted, so the two totals cannot coincide.
    await ownFromSheet(appPage, 'Lightning Bolt');
    await appPage.getByRole('button', { name: 'Wishlist' }).last().click();

    await appPage.getByRole('button', { name: 'My Collection' }).click();

    // The label names what is being summed, so the two tabs are not mistaken for one another.
    await expect(appPage.getByText(/value of owned copies/i)).toBeVisible();

    // The tab carries a count badge in its accessible name; the per-card toggle does not.
    await appPage.getByRole('button', { name: /^Wishlist \d+$/ }).click();
    await expect(appPage.getByText(/value of the wishlist/i)).toBeVisible();
  });

  test('narrows the collection by card name', async ({ appPage }) => {
    await ownFromSheet(appPage, 'Lightning Bolt');
    await ownFromSheet(appPage, 'Counterspell');

    await appPage.getByRole('button', { name: 'My Collection' }).click();
    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeVisible();
    await expect(appPage.getByRole('button', { name: 'Counterspell', exact: true })).toBeVisible();

    await appPage.getByPlaceholder(/card name/i).fill('counter');

    await expect(appPage.getByRole('button', { name: 'Counterspell', exact: true })).toBeVisible();
    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeHidden();
  });

  test('says nothing matched when the name filter excludes everything', async ({ appPage }) => {
    await ownFromSheet(appPage, 'Lightning Bolt');
    await appPage.getByRole('button', { name: 'My Collection' }).click();

    await appPage.getByPlaceholder(/card name/i).fill('zzzzz');

    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeHidden();
  });

  // Seeded directly: the UI can only mark whichever printing the search returned.
  test('tells two printings of the same card apart', async ({ appPage }) => {
    await appPage.getByRole('button', { name: 'My Collection' }).click();
    await appPage.evaluate(async () => {
      const row = (id: string, set: string, quantity: number, lang: string) => ({
        id,
        oracleId: 'bolt-oracle',
        name: 'Lightning Bolt',
        set,
        rarity: 'common',
        quantity,
        wishlist: false,
        updatedAt: new Date().toISOString(),
        card: {
          id,
          oracle_id: 'bolt-oracle',
          name: 'Lightning Bolt',
          set,
          set_name: set.toUpperCase(),
          lang,
          type_line: 'Instant',
          rarity: 'common',
          cmc: 1,
          colors: ['R'],
          color_identity: ['R'],
          collector_number: '1',
          prices: { usd: set === 'm10' ? '2.00' : '9.00' }
        }
      });

      const database: IDBDatabase = await new Promise((resolve, reject) => {
        const request = indexedDB.open('MagicDecksDB');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction('collection', 'readwrite');
        const store = transaction.objectStore('collection');
        store.put(row('p-m10', 'm10', 10, 'en'));
        store.put(row('p-lea', 'lea', 5, 'pt'));
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    });

    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Collection' }).click();

    // One row per printing, each labelled — and the language only when it is not English.
    await expect(appPage.getByText(/^M10\s*Common$/)).toBeVisible();
    await expect(appPage.getByText(/^LEA PT\s*Common$/)).toBeVisible();

    // 15 copies across 2 printings, valued independently: 10 × $2 + 5 × $9.
    await expect(appPage.getByText('15')).toBeVisible();
    await expect(appPage.getByText('$65.00')).toBeVisible();
  });

  // Scryfall names a double-faced card on its faces only: some views showed it in English, others not.
  test('shows and finds a double-faced card by the name and the colors printed on it', async ({ appPage }) => {
    await appPage.getByRole('button', { name: 'My Collection' }).click();
    await appPage.evaluate(async () => {
      const face = (name: string, printed_name: string, colors: string[]) => ({
        name,
        printed_name,
        colors,
        type_line: 'Legendary Creature'
      });
      const card = {
        id: 'esika',
        oracle_id: 'esika',
        name: 'Esika, God of the Tree // The Prismatic Bridge',
        lang: 'pt',
        type_line: 'Legendary Creature // Legendary Enchantment',
        rarity: 'mythic',
        cmc: 3,
        set: 'khm',
        set_name: 'Kaldheim',
        collector_number: '168',
        card_faces: [
          face('Esika, God of the Tree', 'Esika, Deusa da Árvore', ['G']),
          face('The Prismatic Bridge', 'A Ponte Prismática', ['W', 'U', 'B', 'R', 'G'])
        ],
        prices: { usd: '21.80' }
      };
      const database: IDBDatabase = await new Promise((resolve, reject) => {
        const request = indexedDB.open('MagicDecksDB');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction('collection', 'readwrite');
        transaction.objectStore('collection').put({
          id: card.id,
          oracleId: card.oracle_id,
          name: card.name,
          set: card.set,
          rarity: card.rarity,
          quantity: 1,
          wishlist: false,
          updatedAt: new Date().toISOString(),
          card
        });
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    });
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Collection' }).click();

    const printed = 'Esika, Deusa da Árvore // A Ponte Prismática';
    const grid = appPage.locator('[class*="card-grid-"]');
    await expect(grid.getByText(printed).first()).toBeVisible();
    // The band over the cards says what its shares are of.
    await expect(appPage.getByText('Value:', { exact: true })).toBeVisible();

    // Typed without the accent, as people do.
    await appPage.getByPlaceholder(/card name/i).fill('prismatica');
    await expect(grid.getByText(printed).first()).toBeVisible();

    // Scryfall gives the colors of these cards on the faces only, never on the card.
    await appPage
      .getByRole('button', { name: /filters/i })
      .first()
      .click();
    await appPage.getByRole('button', { name: 'Green', exact: true }).first().click();
    await expect(grid.getByText(printed).first()).toBeVisible();
    // The open panel would cover the views.
    await appPage.keyboard.press('Escape');

    // At this width the five views stand side by side, and the checklist's narrow columns cut names.
    await appPage.setViewportSize({ width: 2560, height: 1080 });
    await appPage.getByRole('radio', { name: 'List', exact: true }).click();
    const row = appPage.getByRole('row').filter({ hasText: printed });
    await expect(row.locator('[lang="en"]')).toHaveText('Esika, God of the Tree // The Prismatic Bridge');

    await appPage.getByRole('radio', { name: 'Checklist' }).click();
    const name = appPage.locator('.collection-row').getByRole('button', { name: printed, exact: true });
    await expect(name).toBeVisible();
    expect(await name.evaluate((el) => el.scrollWidth - el.clientWidth), 'the name is cut').toBeLessThanOrEqual(0);
  });

  /**
   * A real collection file is thousands of rows against a deliberately paced endpoint, so the
   * import takes tens of seconds. It used to show nothing at all: one disabled button, no
   * progress, no way to tell a slow import from a hung one.
   */
  test('the import reports progress while it runs, then what it did', async ({ appPage }) => {
    // Held open long enough for the panel to be observable, the way a real chunk would.
    await appPage.route('**/api.scryfall.com/cards/collection', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          object: 'list',
          not_found: [],
          data: [{ ...stubCard({ name: 'Sol Ring', id: 'sol-ring' }), set: 'c21', collector_number: '263' }]
        })
      });
    });

    await appPage.getByRole('button', { name: 'My Collection' }).click();
    const input = appPage.locator('input[type="file"][accept*="csv"]');
    await input.setInputFiles({
      name: 'collection.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        'Name,Set,Collector Number,Quantity,Wishlist,Scryfall ID\nSol Ring,c21,263,2,false,sol-ring\n'
      )
    });

    // Named, counted and bounded: the three things the disabled button did not say.
    await expect(appPage.getByText('Importing collection')).toBeVisible();
    await expect(appPage.getByText(/of 1 rows processed/)).toBeVisible();

    await expect(appPage.getByRole('status').filter({ hasText: /cards imported/i })).toBeVisible();
    await expect(appPage.getByText('Importing collection')).toBeHidden();
  });

  // Re-importing the same file must not add the copies again: `mergeEntries` sums quantities,
  // so the rows already owned have to be skipped rather than resolved a second time.
  test('a second import of the same file skips what is already owned', async ({ appPage }) => {
    let requests = 0;
    await appPage.route('**/api.scryfall.com/cards/collection', async (route) => {
      requests += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          object: 'list',
          not_found: [],
          data: [{ ...stubCard({ name: 'Sol Ring', id: 'sol-ring' }), set: 'c21', collector_number: '263' }]
        })
      });
    });

    const file = {
      name: 'collection.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        'Name,Set,Collector Number,Quantity,Wishlist,Scryfall ID\nSol Ring,c21,263,2,false,sol-ring\n'
      )
    };

    await appPage.getByRole('button', { name: 'My Collection' }).click();
    const input = appPage.locator('input[type="file"][accept*="csv"]');

    await input.setInputFiles(file);
    await expect(appPage.getByRole('status').filter({ hasText: /1 cards imported/i })).toBeVisible();
    await expect(appPage.getByText('2', { exact: true }).first()).toBeVisible();

    await input.setInputFiles(file);
    await expect(appPage.getByRole('status').filter({ hasText: /already in your collection/i })).toBeVisible();
    // The second run asked Scryfall nothing, and the count stayed at two copies.
    expect(requests).toBe(1);
    await expect(appPage.getByText('4', { exact: true })).toHaveCount(0);
  });
});

test('a wished card that arrived moves to the collection, and back with undo', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
  await appPage
    .getByRole('button', { name: /^Wishlist/ })
    .first()
    .click();
  await appPage.getByRole('button', { name: 'My Collection' }).click();
  await appPage.getByRole('button', { name: /^Wishlist \d+$/ }).click();

  const card = appPage.getByRole('button', { name: 'Lightning Bolt', exact: true });
  await appPage.getByRole('button', { name: 'Got it' }).click();
  await expect(card).toBeHidden();
  await appPage.getByRole('button', { name: 'Undo' }).click();
  await expect(card).toBeVisible();
  await expect(appPage.getByRole('button', { name: 'Got it' })).toBeVisible();
});

test('a wished card says which deck it is for', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
  await appPage
    .getByRole('button', { name: /^Wishlist/ })
    .first()
    .click();
  await appPage.getByRole('button', { name: 'My Collection' }).click();
  await appPage.getByRole('button', { name: /^Wishlist \d+$/ }).click();
  await expect(appPage.locator('.collection-card-for')).toHaveText('No deck');

  await seedDecks(appPage, ['Burn', 'Izzet'], [stubCard()]);
  await appPage.reload();
  await appPage.getByRole('button', { name: 'My Collection' }).click();
  await appPage.getByRole('button', { name: /^Wishlist \d+$/ }).click();
  await expect(appPage.locator('.collection-card-for')).toHaveText('For Burn, Izzet');
});

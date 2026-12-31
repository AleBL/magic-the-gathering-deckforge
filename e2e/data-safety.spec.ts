import { expect, mockScryfall, stubCard, test } from './fixtures';
import { seedDecks } from './seed';
import type { Page } from '@playwright/test';

/** What IndexedDB holds, whatever the screen says. */
const readDeck = (page: Page, name: string) =>
  page.evaluate(async (deckName) => {
    const database: IDBDatabase = await new Promise((resolve, reject) => {
      const request = indexedDB.open('MagicDecksDB');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const decks: { name: string; cards: unknown[]; notes?: string; relatedTokens?: unknown[] }[] = await new Promise(
      (resolve, reject) => {
        const request = database.transaction('decks').objectStore('decks').getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }
    );
    database.close();
    return decks.find((deck) => deck.name === deckName) ?? null;
  }, name);

const storedDeck = async (page: Page, name: string) => (await readDeck(page, name))?.cards.length ?? null;

const search = (page: Page) => page.getByRole('region', { name: 'Search' });
const deckPane = (page: Page) => page.getByRole('region', { name: 'Current deck' });

async function editSeededDeck(page: Page, extra?: object, cards?: Parameters<typeof seedDecks>[2]) {
  await page.goto('/');
  await page.getByRole('button', { name: 'My Decks' }).click();
  await expect(page.getByRole('heading', { name: /Saved decks/ })).toBeVisible();
  await seedDecks(page, ['Burn'], cards, extra);
  await page.reload();
  await page.getByRole('button', { name: 'My Decks' }).click();
  await page.getByRole('button', { name: /Burn/ }).first().click();
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await expect(deckPane(page).getByRole('heading', { name: 'Burn' })).toBeVisible();
}

async function addBolts(page: Page, copies: number) {
  await search(page).getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
  await search(page).getByRole('combobox', { name: 'Search cards...' }).press('Enter');
  for (let copy = 0; copy < copies; copy += 1) {
    await search(page)
      .getByRole('button', { name: /^Add .*Lightning Bolt/ })
      .first()
      .click();
  }
}

test.describe('a deck open in two windows', () => {
  // The window left behind used to save its old copy when it closed: 65 cards went back to 60.
  test('the window closed last does not bring an old copy back', async ({ appPage, context }) => {
    await editSeededDeck(appPage);
    // The other window opens on the session, which is stored a moment after the deck opens.
    await appPage.waitForFunction(() => window.localStorage.getItem('deckforge_draft_deck')?.includes('Burn'));
    const left = await context.newPage();
    await left.addInitScript(() => window.localStorage.setItem('deckforge_language', 'en'));
    await mockScryfall(left);
    await left.goto('/');
    await left.getByRole('button', { name: 'My Decks' }).click();
    await expect(deckPane(left).getByRole('heading', { name: 'Burn' })).toBeVisible();

    await addBolts(appPage, 3);
    await expect.poll(() => storedDeck(appPage, 'Burn')).toBe(4);
    await appPage.close({ runBeforeUnload: true });
    // The other window shows the newer deck without being touched.
    await expect(deckPane(left)).toContainText('4 cards');
    await left.close({ runBeforeUnload: true });

    const reopened = await context.newPage();
    await mockScryfall(reopened);
    await reopened.goto('/');
    await reopened.getByRole('button', { name: 'My Decks' }).click();
    await reopened.waitForTimeout(1200);
    expect(await storedDeck(reopened, 'Burn')).toBe(4);
  });

  // A window the browser had frozen never hears of the newer deck: only its session is left.
  test('a session older than the saved deck opens the saved deck', async ({ appPage }) => {
    await editSeededDeck(appPage);
    const session = () => appPage.evaluate(() => window.localStorage.getItem('deckforge_draft_deck'));
    await expect.poll(async () => JSON.parse((await session()) ?? '{}').deck?.saved).toBe(true);
    const old = await session();

    await addBolts(appPage, 3);
    await expect.poll(() => storedDeck(appPage, 'Burn')).toBe(4);
    await appPage.getByRole('button', { name: 'Done' }).click();
    await expect.poll(session).toBeNull();

    await appPage.addInitScript((draft) => window.localStorage.setItem('deckforge_draft_deck', draft!), old);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await expect(deckPane(appPage)).toContainText('4 cards');
    await appPage.waitForTimeout(1200);
    expect(await storedDeck(appPage, 'Burn')).toBe(4);
  });

  test('restoring a backup reaches the deck open in the editor', async ({ appPage }) => {
    await editSeededDeck(appPage);
    await appPage.getByRole('button', { name: 'Profile & Settings' }).click();
    await appPage.getByRole('button', { name: /^Backup/ }).click();
    const [download] = await Promise.all([
      appPage.waitForEvent('download'),
      appPage.getByRole('button', { name: 'Export backup' }).click()
    ]);
    const file = await download.path();
    await appPage.keyboard.press('Escape');

    await addBolts(appPage, 3);
    await expect.poll(() => storedDeck(appPage, 'Burn')).toBe(4);

    await appPage.getByRole('button', { name: 'Profile & Settings' }).click();
    await appPage.getByRole('button', { name: /^Backup/ }).click();
    await appPage.getByRole('dialog', { name: 'Settings' }).locator('input[type="file"]').setInputFiles(file);
    await appPage.getByRole('button', { name: 'Replace everything' }).click();
    await appPage.getByRole('button', { name: 'Yes, delete and replace' }).click();
    await expect(appPage.getByText(/Restored 1 deck/)).toBeVisible();

    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await appPage.waitForTimeout(1200);
    expect(await storedDeck(appPage, 'Burn')).toBe(1);
  });
});

// Both used to rebuild the open deck from its cards alone, and autosave wrote the loss down.
test('an imported list and the suggested lands keep the notes and tokens of the open deck', async ({ appPage }) => {
  const notes = 'Mulligan hands without a one-drop.';
  const treasure = { ...stubCard({ name: 'Treasure', typeLine: 'Token Artifact — Treasure' }), layout: 'token' };
  const expectKept = async () => {
    const deck = await readDeck(appPage, 'Burn');
    expect(deck?.notes).toBe(notes);
    expect(deck?.relatedTokens).toHaveLength(1);
  };
  await appPage.route('**/api.scryfall.com/cards/collection', (route) =>
    route.fulfill({ json: { data: [stubCard()], not_found: [] } })
  );
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await editSeededDeck(appPage, {
    cards: [],
    notes,
    relatedTokens: [{ tokenCard: treasure, generatorCardName: 'Manual' }]
  });

  await deckPane(appPage).getByRole('button', { name: 'Import deck' }).click();
  const dialog = appPage.getByRole('dialog', { name: 'Import deck from text' });
  await dialog.getByRole('textbox').fill('4 Lightning Bolt');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await appPage.getByRole('button', { name: 'Continue' }).click();
  await expect.poll(() => storedDeck(appPage, 'Burn')).toBe(4);
  await expectKept();

  await appPage.getByRole('radio', { name: 'Analysis' }).click();
  await appPage
    .getByRole('navigation', { name: 'Parts of the analysis' })
    .getByRole('button', { name: 'Mana base', exact: true })
    .click();
  await appPage.getByRole('button', { name: 'Apply suggested basic lands' }).click();
  await expect.poll(() => storedDeck(appPage, 'Burn')).toBeGreaterThan(4);
  await expectKept();
});

test.describe('the collection counts every tap', () => {
  test.beforeEach(async ({ appPage }) => {
    await mockScryfall(appPage, [stubCard()]);
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    await appPage.getByRole('button', { name: 'Lightning Bolt', exact: true }).first().click();
  });

  // Each tap read the count before the previous one had been written, so five counted as one.
  test('five taps in a row add five copies', async ({ appPage }) => {
    const sheet = appPage.getByRole('dialog').first();
    await sheet.getByRole('button', { name: 'Add one copy' }).evaluate((button: HTMLElement) => {
      for (let tap = 0; tap < 5; tap += 1) button.click();
    });
    await expect(
      appPage
        .getByRole('status')
        .filter({ hasText: /5 copies/ })
        .first()
    ).toBeVisible();
  });

  test('a copy that could not be saved is not announced as added', async ({ appPage }) => {
    await appPage.evaluate(() => {
      IDBObjectStore.prototype.put = () => {
        throw new DOMException('The storage is full', 'QuotaExceededError');
      };
    });
    await appPage.getByRole('dialog').first().getByRole('button', { name: 'Add one copy' }).click();
    await expect(appPage.getByText(/Could not save to your collection/)).toBeVisible();
    await expect(appPage.getByText(/added to your collection/i)).toHaveCount(0);
  });
});

// The same printing in the main deck and the sideboard: each action reached the main deck's copies.
test('a sideboard copy is removed, put back and moved without touching the main deck', async ({ appPage }) => {
  const bolt = stubCard();
  const inZone = (zone: string) => ({ ...bolt, zone });
  await editSeededDeck(appPage, undefined, [inZone('main'), inZone('main'), inZone('main'), inZone('sideboard')]);
  const zones = async () =>
    ((await readDeck(appPage, 'Burn'))?.cards as { zone?: string }[]).map((card) => card.zone).join(' ');

  const pane = deckPane(appPage);
  await pane.getByRole('tab', { name: /^Sideboard/ }).click();
  await pane.getByRole('button', { name: /^Remove a copy of/ }).click();
  await expect.poll(zones).toBe('main main main');

  await appPage.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(zones).toBe('main main main sideboard');

  await pane
    .locator('[draggable="true"]')
    .first()
    .dragTo(pane.getByRole('tab', { name: /^Maybeboard/ }));
  await expect.poll(zones).toBe('main main main maybeboard');
});

// Prices and legality were kept as on the day a card was saved: a ban never reached the deck.
test('saved cards take the current price and legality', async ({ appPage }) => {
  const id = '11111111-1111-4111-8111-111111111111';
  const bolt = stubCard({ id });
  await appPage.route('**/api.scryfall.com/cards/collection', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [
          { ...bolt, prices: { usd: '42.00', eur: '40.00' }, legalities: { ...bolt.legalities, modern: 'banned' } }
        ]
      })
    })
  );
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await expect(appPage.getByRole('heading', { name: /Saved decks/ })).toBeVisible();
  await seedDecks(appPage, ['Burn'], [bolt]);
  await appPage.reload();
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await appPage.getByRole('button', { name: /Burn/ }).first().click();
  await appPage.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await expect(deckPane(appPage)).toContainText('~$1.00');
  // The deck open in the editor follows, without a reload.
  await expect(deckPane(appPage)).toContainText('~$42.00', { timeout: 20_000 });
});

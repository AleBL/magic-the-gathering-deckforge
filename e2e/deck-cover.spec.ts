import { readFileSync } from 'node:fs';
import { expect, stubCard, test } from './fixtures';
import { seedDecks } from './seed';
import type { Page } from '@playwright/test';

const artOf = (name: string) => `https://cards.scryfall.io/art_crop/${name}.jpg`;
const card = (id: string, name: string) => ({ ...stubCard({ name }), id, image_uris: { art_crop: artOf(id) } });

async function openBurn(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(page, ['Burn'], [card('bolt', 'Lightning Bolt'), card('guide', 'Goblin Guide')]);
  await page.reload();
  await page.getByRole('button', { name: /Burn/ }).first().click();
}

async function chooseGoblinGuide(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Set cover' });
  await dialog.getByRole('button', { name: 'Goblin Guide' }).click();
  await dialog.getByRole('slider', { name: 'Framing' }).fill('80');
  await dialog.getByRole('button', { name: 'Use this cover' }).click();
  await expect(dialog).toBeHidden();
}

const HEADER = '.deck-header-art img';
const ENTRY = '.deck-box-entry .deck-box-art-image';

async function expectGoblinGuide(page: Page, ...places: string[]) {
  for (const place of places) {
    await expect(page.locator(place)).toHaveAttribute('src', artOf('guide'));
    await expect(page.locator(place)).toHaveCSS('object-position', '50% 80%');
  }
}

// The open deck kept its old picture until it was opened again.
test('a cover chosen for the open deck shows in its header and in the list, and stays', async ({ appPage }) => {
  await openBurn(appPage);
  await appPage.getByRole('button', { name: 'More actions Burn' }).click();
  await appPage.getByRole('menuitem', { name: 'Set cover' }).click();
  await chooseGoblinGuide(appPage);

  await expectGoblinGuide(appPage, HEADER, ENTRY);
  await appPage.reload();
  await expectGoblinGuide(appPage, HEADER, ENTRY);
});

test('the cover in the editor changes the cover', async ({ appPage }) => {
  await openBurn(appPage);
  await appPage.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await appPage.getByRole('button', { name: 'Set cover' }).click();
  await chooseGoblinGuide(appPage);
  await expectGoblinGuide(appPage, '.deck-edit-cover img');

  await appPage.getByRole('button', { name: 'Done' }).first().click();
  await expectGoblinGuide(appPage, HEADER, ENTRY);
});

// The editor hands the export its working copy, which has no cover of its own.
test('the image exported from the editor carries the chosen cover', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.route('**/art_crop/*.jpg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      headers: { 'access-control-allow-origin': '*' },
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="626" height="457"><rect width="626" height="457" fill="${
        route.request().url() === artOf('guide') ? '#00ff00' : '#ff0000'
      }"/></svg>`
    })
  );
  await openBurn(appPage);
  await appPage.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await appPage.getByRole('button', { name: 'Deck', exact: true }).click();
  await appPage.getByRole('button', { name: 'Set cover' }).click();
  await chooseGoblinGuide(appPage);

  await appPage.getByRole('button', { name: 'Actions', exact: true }).click();
  await appPage.getByRole('button', { name: 'Export', exact: true }).click();
  await appPage.getByRole('tab', { name: 'Image' }).click();
  const [download] = await Promise.all([
    appPage.waitForEvent('download'),
    appPage.getByRole('button', { name: 'Download image' }).click()
  ]);

  const png = readFileSync(await download.path()).toString('base64');
  const [art, artEdge, paper] = await appPage.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    // The page is drawn at twice its size: the art takes its right side and fades into the paper.
    return [
      [1800, 200],
      [944, 200],
      [60, 200]
    ].map(([x, y]) => [...context.getImageData(x, y, 1, 1).data]);
  }, png);
  expect(art).toEqual([0, 255, 0, 255]);
  artEdge.forEach((channel, index) => expect(Math.abs(channel - paper[index])).toBeLessThanOrEqual(6));
});

// The header is tall for the art, and only its last strip stays over the cards.
for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 }
]) {
  test(`the open deck's art scrolls away and leaves a thin header at ${viewport.width}px`, async ({ appPage }) => {
    await appPage.setViewportSize(viewport);
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await seedDecks(
      appPage,
      ['Long'],
      Array.from({ length: 40 }, (_, index) => card(`card-${index}`, `Card ${index}`))
    );
    await appPage.reload();
    await appPage.getByRole('button', { name: /Long/ }).first().click();

    const header = appPage.locator('.panel-header-sticky');
    await expect(appPage.locator('.deck-header-art')).toBeVisible();
    await appPage.locator('.deck-row').last().scrollIntoViewIfNeeded();
    await expect(header).toHaveAttribute('data-stuck', 'true');
    await expect(appPage.locator('.deck-header-art')).toBeHidden();
    const name = appPage.getByRole('heading', { name: 'Long' }).last();
    await expect(name).toBeInViewport();
    // In view is not enough: on a phone the app's own bar stood over the name.
    await expect
      .poll(() =>
        name.evaluate((el) => {
          const { x, y, height } = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(x + 8, y + height / 2));
        })
      )
      .toBe(true);

    const strip = await header.evaluate((el) => {
      const scroller = document.querySelector('.deck-preview-section')!.closest('.lg\\:overflow-y-auto')!;
      const top = Math.max(0, scroller.getBoundingClientRect().top);
      return el.getBoundingClientRect().bottom - top;
    });
    expect(strip).toBeLessThan(140);
  });
}

// The notes stand in the cover's header; opened, a list drops over the page and closes as a menu does.
test('the notes in the cover open one list at a time, closed by Escape or a press outside', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(appPage, ['Burn', 'Elves'], [card('bolt', 'Lightning Bolt'), card('guide', 'Goblin Guide')]);
  await appPage.evaluate(async () => {
    const request = indexedDB.open('MagicDecksDB');
    const database: IDBDatabase = await new Promise((resolve) => (request.onsuccess = () => resolve(request.result)));
    const store = database.transaction('decks', 'readwrite').objectStore('decks');
    const all: IDBRequest<{ format: string }[]> = store.getAll();
    await new Promise((resolve) => (all.onsuccess = resolve));
    await Promise.all(
      all.result.map((deck) => new Promise((resolve) => (store.put({ ...deck, format: 'modern' }).onsuccess = resolve)))
    );
  });
  await appPage.reload();
  await appPage.getByRole('button', { name: /Burn/ }).first().click();

  const notes = appPage.locator('.deck-header-id .deck-notices');
  const headerHeight = () =>
    appPage
      .locator('.panel-header-sticky')
      .first()
      .evaluate((header) => header.clientHeight);
  const lists = notes.locator('ul');
  const closedHeight = await headerHeight();
  const triggers = notes.getByRole('button', { expanded: false });
  await triggers.last().click();
  await expect(lists).toHaveCount(1);
  expect(await headerHeight()).toBe(closedHeight);
  await triggers.first().click();
  await expect(lists).toHaveCount(1);

  await appPage.keyboard.press('Escape');
  await expect(lists).toHaveCount(0);
  await expect(appPage.locator(HEADER)).toBeVisible();

  await triggers.first().click();
  await appPage.mouse.click(1000, 700);
  await expect(lists).toHaveCount(0);

  await triggers.first().click();
  await appPage.getByRole('button', { name: /Elves/ }).first().click();
  await expect(lists).toHaveCount(0);
});

test('closing a deck returns to the list, and nothing drifts over its cover with the effects off', async ({
  appPage
}) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await openBurn(appPage);
  await expect(appPage.locator('.cover-air')).toBeVisible();
  // Kept past the opening effect, the cover's name painted it over the next thing that moved.
  const cover = appPage.locator('.deck-header-art');
  await expect.poll(() => cover.evaluate((art) => art.style.viewTransitionName)).toBe('');
  await appPage.locator('.deck-header-id').getByRole('button', { name: 'My decks' }).click();
  await expect(appPage.locator(HEADER)).toHaveCount(0);
  await expect(appPage.locator('html')).not.toHaveAttribute('data-travel');
  // A name left on the list's cover would clash with the header's at the next opening.
  const named = () =>
    appPage.evaluate(
      () => [...document.querySelectorAll<HTMLElement>('[style]')].filter((el) => el.style.viewTransitionName).length
    );
  await expect.poll(named).toBe(0);

  await appPage.evaluate(() => (document.documentElement.dataset.visualEffects = 'off'));
  await appPage.getByRole('button', { name: /Burn/ }).first().click();
  await expect(appPage.locator(HEADER)).toBeVisible();
  await expect(appPage.locator('.cover-air')).toBeHidden();
});

test('the playtest lays its mat with the cover chosen for the deck', async ({ appPage }) => {
  await openBurn(appPage);
  await appPage.getByRole('button', { name: 'More actions Burn' }).click();
  await appPage.getByRole('menuitem', { name: 'Set cover' }).click();
  await chooseGoblinGuide(appPage);

  await appPage
    .getByRole('button', { name: /playtest/i })
    .first()
    .click();
  await expect(appPage.getByRole('dialog', { name: /playtest/i }).locator('.playmat')).toHaveCSS(
    'background-image',
    `url("${artOf('guide')}")`
  );
});

// A wide page left the middle of the header empty: the commander, or both, fill it, and nothing else does.
test('a wide header shows the commanders alone, each opening its card, and the cover without one', async ({
  appPage
}) => {
  const commander = (id: string, name: string) => ({ ...card(id, name), isCommander: true });
  await appPage.setViewportSize({ width: 1920, height: 1080 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(
    appPage,
    ['Partners'],
    [card('bolt', 'Lightning Bolt'), commander('tymna', 'Tymna the Weaver'), commander('kraum', "Ludevic's Opus")]
  );
  await appPage.reload();
  await appPage
    .getByRole('button', { name: /Partners/ })
    .first()
    .click();

  const panels = appPage.locator('.deck-header-panels > button');
  await expect(panels).toHaveCount(2);
  await expect(panels.locator('img').first()).toHaveAttribute('src', artOf('tymna'));
  await expect(panels.locator('img').last()).toHaveAttribute('src', artOf('kraum'));

  // Near the top, where the row of words stands before the pictures.
  await panels.first().click({ position: { x: 300, y: 60 } });
  const details = appPage.getByRole('dialog', { name: /Tymna the Weaver/ });
  await expect(details).toBeVisible();
  await appPage.keyboard.press('Escape');
  await expect(details).toBeHidden();
  // The closed sheet takes its history entry back a moment later, which would cancel the next page load.
  await expect.poll(() => appPage.evaluate(() => window.history.state?.surface ?? 0)).toBe(0);

  await openBurn(appPage);
  await expect(panels).toHaveCount(1);
  await expect(panels.locator('img')).toHaveAttribute('src', artOf('bolt'));

  await appPage.setViewportSize({ width: 1440, height: 900 });
  await expect(panels).toHaveCount(0);
  await expect(appPage.locator(HEADER)).toHaveAttribute('src', artOf('bolt'));
});

// A localized printing is mostly a low resolution scan; not every one has an English twin.
test('a localized cover is drawn from the English scan, or from its own without one', async ({ appPage }) => {
  const scan = 'https://api.scryfall.com/cards/dmr/45/en?format=image&version=art_crop';
  let hasTwin = true;
  await appPage.route(scan, (route) =>
    hasTwin
      ? route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' })
      : route.fallback()
  );
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(
    appPage,
    ['Raio'],
    [{ ...card('raio', 'Lightning Bolt'), lang: 'pt', set: 'dmr', collector_number: '45', image_status: 'lowres' }]
  );
  await appPage.reload();
  await appPage.getByRole('button', { name: /Raio/ }).first().click();
  await expect(appPage.locator(HEADER)).toHaveAttribute('src', scan);

  hasTwin = false;
  await appPage.reload();
  await expect(appPage.locator(HEADER)).toHaveAttribute('src', artOf('raio'));
});

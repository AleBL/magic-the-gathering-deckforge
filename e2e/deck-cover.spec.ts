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
    await expect(appPage.getByRole('heading', { name: 'Long' }).last()).toBeInViewport();

    const strip = await header.evaluate((el) => {
      const scroller = document.querySelector('.deck-preview-section')!.closest('.lg\\:overflow-y-auto')!;
      const top = Math.max(0, scroller.getBoundingClientRect().top);
      return el.getBoundingClientRect().bottom - top;
    });
    expect(strip).toBeLessThan(140);
  });
}

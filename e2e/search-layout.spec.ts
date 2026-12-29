import { expect, test } from './fixtures';
import { CARD_SELECTOR, seedDecks } from './seed';
import type { Page } from '@playwright/test';

const DECK = 'Seeded Burn';

/** Opens the seeded deck in the editor, then goes back to the search with it still open. */
async function searchWhileEditing(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'My Decks' }).first().click();
  await seedDecks(page, [DECK]);
  await page.reload();
  await page.getByRole('button', { name: 'My Decks' }).first().click();
  await page.locator('.deck-box').first().click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
}

const openSearchTab = (page: Page) => page.getByRole('button', { name: 'Search cards', exact: true }).first().click();
const top = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())?.y ?? NaN;

test.describe('the search page on a wide window', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('keeps the filters open beside the results, and filters with one click', async ({ appPage }) => {
    await appPage.goto('/');
    await expect(appPage.getByRole('button', { name: 'Advanced Filters' })).toHaveCount(0);

    const request = appPage.waitForRequest((req) => decodeURIComponent(req.url()).includes('r:rare'));
    await appPage.getByRole('radiogroup', { name: 'Rarity' }).getByRole('radio', { name: 'Rare', exact: true }).click();
    await request;

    const filters = await appPage.getByRole('complementary', { name: 'Advanced filters' }).boundingBox();
    const card = await appPage.locator(CARD_SELECTOR).first().boundingBox();
    expect(card!.x).toBeGreaterThan(filters!.x + filters!.width);
    // The column scrolls inside the page, so its foot is always at hand.
    await expect(appPage.getByRole('button', { name: /^Clear .*filters?$/i })).toBeInViewport();
  });

  test('names the open deck once, on one line above the results', async ({ appPage }) => {
    await searchWhileEditing(appPage);
    await openSearchTab(appPage);
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
    await expect(appPage.getByText('1 card', { exact: true })).toBeVisible();

    await expect(appPage.getByText(DECK, { exact: true })).toHaveCount(1);
    expect((await appPage.locator('.editing-banner').boundingBox())!.height).toBeLessThan(64);
    expect(await top(appPage, CARD_SELECTOR)).toBeLessThan(310);

    await appPage.getByRole('button', { name: 'Open deck', exact: true }).click();
    await expect(appPage.getByRole('button', { name: 'Done', exact: true }).first()).toBeVisible();
  });

  test('folds the filters behind their button inside the editor, where the deck takes that side', async ({
    appPage
  }) => {
    await searchWhileEditing(appPage);
    await expect(appPage.getByRole('button', { name: 'Advanced Filters' })).toBeVisible();
    await expect(appPage.getByRole('complementary', { name: 'Advanced filters' })).toHaveCount(0);
    await expect(appPage.getByText('Adding to')).toHaveCount(0);
  });
});

test.describe('the search page on a tablet', () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test('puts filters, colours and type on one line, the card size on the heading', async ({ appPage }) => {
    await appPage.goto('/');
    const middle = async (name: string | RegExp, role: 'button' | 'radio' | 'heading' = 'button') => {
      const box = await appPage.getByRole(role, { name }).first().boundingBox();
      return box!.y + box!.height / 2;
    };
    const filters = await middle('Advanced Filters');
    expect(Math.abs((await middle('Red')) - filters)).toBeLessThan(6);
    expect(Math.abs((await middle('Type')) - filters)).toBeLessThan(6);
    const heading = await middle(/^Popular in/, 'heading');
    expect(Math.abs((await middle('Small', 'radio')) - heading)).toBeLessThan(6);
  });
});

test.describe('the search page on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('fits the open deck and Done in the width', async ({ appPage }) => {
    await searchWhileEditing(appPage);
    await openSearchTab(appPage);
    const done = await appPage.locator('.editing-banner').getByRole('button', { name: 'Done' }).boundingBox();
    expect(done!.x + done!.width).toBeLessThanOrEqual(390);
    const overflow = await appPage.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});

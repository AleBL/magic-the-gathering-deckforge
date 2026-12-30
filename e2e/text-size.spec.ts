import type { Page } from '@playwright/test';
import { expect, stubCard, test } from './fixtures';
import { seedDecks } from './seed';

const sizeOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));

async function openBurn(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(page, ['Burn'], [stubCard()]);
  await page.reload();
  await page.getByRole('button', { name: /Burn/ }).first().click();
}

// Every monitor got the same letters, so a large one, read from farther away, had the smallest.
test('the text grows with the window', async ({ appPage }) => {
  await openBurn(appPage);
  const sizes: number[] = [];
  for (const width of [1440, 1920, 2560]) {
    await appPage.setViewportSize({ width, height: 1000 });
    sizes.push(await sizeOf(appPage, '.deck-card-name'));
  }
  expect(sizes).toEqual([16, 18, 20]);
});

// The names of the cards ignored the choice, and they are most of what a deck page shows.
test('five sizes to choose from, each larger on the names of the cards, and the choice stays', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await openBurn(appPage);
  await appPage.getByRole('button', { name: 'Profile & settings' }).click();
  const choice = appPage.getByRole('radiogroup', { name: 'Text size' });
  const sizes: number[] = [];
  for (const name of ['Smaller', 'Normal', 'Large', 'Larger', 'Largest']) {
    await choice.getByRole('radio', { name, exact: true }).click();
    sizes.push(await sizeOf(appPage, '.deck-card-name'));
  }
  expect(sizes).toEqual([...new Set(sizes)].sort((a, b) => a - b));
  expect(sizes).toHaveLength(5);

  await appPage.reload();
  await expect(appPage.locator('.deck-card-name').first()).toBeVisible();
  expect(await sizeOf(appPage, '.deck-card-name')).toBe(sizes[4]);
});

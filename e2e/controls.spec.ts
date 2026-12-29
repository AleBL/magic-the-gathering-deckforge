import type { Locator, Page } from '@playwright/test';
import { expect, stubCard, test } from './fixtures';
import { seedDecks } from './seed';

const edge = (control: Locator) =>
  control.evaluate((el) => {
    const { height, borderColor, borderRadius, backgroundColor } = getComputedStyle(el);
    return { height, borderColor, borderRadius, backgroundColor };
  });

async function openLifeCounter(page: Page) {
  await page.getByRole('button', { name: 'Profile & settings' }).click();
  await page.getByRole('button', { name: 'Life counter' }).click();
  return page.getByRole('dialog', { name: 'Life counter' });
}

// Each screen drew its own: seven dropdowns and thirteen ways out of a window.
test('a dropdown and a way out look the same in every window', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  // Enough decks for the list to show its search and its order.
  await seedDecks(
    appPage,
    Array.from({ length: 9 }, (_, index) => `Deck ${index}`),
    [stubCard()]
  );
  await appPage.reload();
  const sort = await edge(appPage.locator('.deck-list-pinned select'));
  expect(sort.height).toBe('40px');

  await appPage.keyboard.press('?');
  const shortcuts = await edge(appPage.getByRole('dialog').locator('.close-button'));
  expect(shortcuts.height).toBe('36px');
  await appPage.keyboard.press('Escape');

  const counter = await openLifeCounter(appPage);
  expect(await edge(counter.getByRole('combobox').first())).toEqual(sort);
  expect(await edge(counter.locator('.close-button').first())).toEqual(shortcuts);
});

test('the controls of a phone are a finger wide', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.goto('/');
  const counter = await openLifeCounter(appPage);
  for (const control of [
    counter.locator('.close-button').first(),
    counter.getByRole('combobox').first(),
    counter.locator('.life-player-name').first()
  ]) {
    expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

// These fields turned the browser's outline off and put nothing in its place.
test('a window’s search shows that it has the keyboard', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.keyboard.press('Control+k');
  const field = appPage.getByRole('dialog').getByRole('textbox');
  await expect(field).toBeFocused();
  await expect(field.locator('xpath=..')).not.toHaveCSS('box-shadow', 'none');
});

import { expect, stubCard, test } from './fixtures';
import { ownFromSheet, seedDecks } from './seed';
import type { Page } from '@playwright/test';

const OFFERED = [
  { ...stubCard({ name: 'Goblin Guide' }), prices: { usd: '0.50', eur: '0.40' } },
  { ...stubCard({ name: 'Ragavan, Nimble Pilferer' }), prices: { usd: '60.00', eur: '55.00' } }
];

const answer = (page: Page, status: number, data: object[]) =>
  page.route('**/api.scryfall.com/cards/search*', (route) =>
    route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify({ object: 'list', total_cards: data.length, has_more: false, data })
    })
  );

async function openSuggestions(page: Page) {
  await page.getByRole('button', { name: 'My decks' }).click();
  await page.getByText('Burn', { exact: true }).first().click();
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await page.getByRole('button', { name: 'Suggestions' }).first().click();
  return page.getByRole('dialog', { name: 'Card suggestions' });
}

test.describe('deck suggestions', () => {
  test.beforeEach(async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My decks' }).click();
    await seedDecks(appPage, ['Burn'], [stubCard()]);
    await appPage.reload();
  });

  test('narrow to what is owned or cheap, with the price on each', async ({ appPage }) => {
    await answer(appPage, 200, OFFERED);
    await appPage.getByRole('button', { name: 'Search cards', exact: true }).click();
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('goblin');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    await ownFromSheet(appPage, 'Goblin Guide');

    const dialog = await openSuggestions(appPage);
    const cards = dialog.locator('.suggestion-card');
    await expect(cards).toHaveCount(2);
    await expect(cards.filter({ hasText: '$60.00' })).toHaveCount(1);
    await dialog.getByRole('radio', { name: 'I own (1)' }).click();
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText('I own');
    await dialog.getByRole('radio', { name: /^Up to .*\(1\)$/ }).click();
    await expect(cards).toContainText('$0.50');
  });

  // A failed request used to read as "No suggestions found".
  test('a failed search says so and can be asked again', async ({ appPage }) => {
    const dialog = await (async () => {
      await answer(appPage, 500, []);
      return openSuggestions(appPage);
    })();
    await expect(dialog.getByText(/Scryfall did not answer/)).toBeVisible({ timeout: 20_000 });
    await answer(appPage, 200, OFFERED);
    await dialog.getByRole('button', { name: /try again/i }).click();
    await expect(dialog.locator('.suggestion-card')).toHaveCount(2);
  });
});

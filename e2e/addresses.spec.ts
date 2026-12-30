import { expect, stubCard, test } from './fixtures';
import { seedDecks } from './seed';
import type { Page } from '@playwright/test';

/** Each page and each deck has an address, and Back undoes one step: the open window, then the page. */

async function withDecks(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(page, ['Burn', 'Control'], [stubCard()]);
  await page.reload();
}

const openDeck = (page: Page, name: string) =>
  page
    .getByRole('button', { name: new RegExp(name) })
    .first()
    .click();

test.describe('addresses and Back', () => {
  test('Back closes the open card, then the deck, then returns to the search', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 390, height: 844 });
    await withDecks(appPage);
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await openDeck(appPage, 'Burn');
    await expect(appPage).toHaveURL(/#decks\/seed-deck-0$/);

    await appPage.getByText('Lightning Bolt').first().click();
    const sheet = appPage.getByRole('dialog');
    await expect(sheet).toBeVisible();

    await appPage.goBack();
    await expect(sheet).toBeHidden();
    await expect(appPage).toHaveURL(/#decks\/seed-deck-0$/);

    await appPage.goBack();
    await expect(appPage).toHaveURL(/#decks$/);

    await appPage.goBack();
    await expect(appPage.getByRole('combobox', { name: 'Search cards...' })).toBeVisible();
  });

  test('a reload opens the same deck again', async ({ appPage }) => {
    await withDecks(appPage);
    await openDeck(appPage, 'Control');
    await expect(appPage).toHaveURL(/#decks\/seed-deck-1$/);

    await appPage.reload();
    await expect(appPage.locator('.deck-title-line')).toHaveText('Control');
  });

  test('Back from the editor is Done: the deck stays, with its changes', async ({ appPage }) => {
    await withDecks(appPage);
    await openDeck(appPage, 'Burn');
    await appPage.getByRole('button', { name: 'Edit', exact: true }).first().click();
    await expect(appPage).toHaveURL(/#decks\/seed-deck-0\/edit$/);
    await appPage.getByRole('button', { name: 'Add a copy of Lightning Bolt' }).first().click();

    await appPage.goBack();
    await expect(appPage).toHaveURL(/#decks\/seed-deck-0$/);
    await expect(appPage.locator('.deck-header-meta')).toContainText('2');
  });
});

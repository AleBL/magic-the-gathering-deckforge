import { expect, test } from './fixtures';
import type { Page } from '@playwright/test';

const search = 'Search cards...';

/** Autosave reports in the editor toolbar; "All changes saved" means the write landed. */
async function expectSaved(page: Page) {
  await expect(page.getByRole('status').filter({ hasText: 'All changes saved' })).toBeVisible();
}

test.describe('deck building', () => {
  test.beforeEach(async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: search }).fill('bolt');
    await appPage.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(appPage.getByRole('button', { name: 'Lightning Bolt' })).toBeVisible();
  });

  // Autosave: there is no Save step. The first card starts a deck, and the deck saves itself.
  test('adding a searched card starts a deck that saves itself', async ({ appPage }) => {
    await appPage.getByRole('button', { name: 'Add to deck' }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();

    await expectSaved(appPage);
    await expect(
      appPage.getByRole('region', { name: 'Current deck' }).getByRole('button', { name: 'Lightning Bolt' }).first()
    ).toBeVisible();
    await expect(appPage.getByRole('button', { name: /save deck/i })).toHaveCount(0);
  });

  // The session remembers the open deck: a reload reopens it instead of starting a second one.
  test('the deck being edited survives a reload', async ({ appPage }) => {
    await appPage.getByRole('button', { name: 'Add to deck' }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await expectSaved(appPage);

    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await expectSaved(appPage);
    await expect(
      appPage.getByRole('region', { name: 'Current deck' }).getByRole('button', { name: 'Lightning Bolt' }).first()
    ).toBeVisible();
  });

  test('a deck stays in the library after the editor closes and the app reloads', async ({ appPage }) => {
    await appPage.getByRole('button', { name: 'Add to deck' }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await expectSaved(appPage);
    await appPage.getByRole('button', { name: 'Done' }).click();

    // Decks live in IndexedDB, not component state: a reload is what proves the write landed.
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await expect(appPage.getByRole('heading', { name: /Saved decks \(1\)/ })).toBeVisible();
    await expect(appPage.getByText('Unnamed deck').first()).toBeVisible();
  });
});

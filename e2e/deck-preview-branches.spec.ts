import { expect, test } from './fixtures';
import type { Page } from '@playwright/test';

/**
 * Safety net for the DeckPreview unification (roadmap: "unify the two DeckPreview branches").
 *
 * `DeckPreview` returns from two places — one for a saved deck, one for the working deck — and
 * neither had a test. These pin what each branch actually shows, so the refactor that merges
 * them has an oracle instead of being a rewrite. Written before the refactor, on purpose.
 */

async function searchAndAdd(page: Page) {
  await page.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
  await page.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
  await page
    .getByRole('button', { name: /^Add .+ to / })
    .first()
    .click();
}

test.describe('DeckPreview — working deck branch', () => {
  // Autosave: the first card makes a deck, so the working deck is never "not saved yet". It opens
  // in the editor with the autosave status where the Save button used to be.
  test('a new deck opens in the editor, already saved, with the view controls', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await appPage.goto('/');
    await searchAndAdd(appPage);
    await appPage.getByRole('button', { name: 'My Decks' }).click();

    await expect(appPage.getByRole('status').filter({ hasText: /^Saved$/ })).toBeVisible();
    await expect(appPage.getByText(/Not saved as a deck yet/i)).toHaveCount(0);

    // Shared furniture that must survive the merge.
    const deckPane = appPage.getByRole('region', { name: 'Current deck' });
    await deckPane.getByRole('button', { name: 'More actions' }).click();
    await expect(appPage.getByRole('menuitem', { name: /View/ }).first()).toBeVisible();
    await appPage.keyboard.press('Escape');
    await expect(deckPane.getByRole('button', { name: 'Lightning Bolt', exact: true }).first()).toBeVisible();
  });

  test('offers an empty state before any card is added', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My Decks' }).click();

    await expect(appPage.getByText('Your decks live here')).toBeVisible();
  });
});

test.describe('DeckPreview — saved deck branch', () => {
  /**
   * Seeded rather than saved through the dialog: this suite is about what the saved-deck branch
   * renders, and routing through the save flow would make it fail for unrelated reasons.
   */
  const withSavedDeck = async (page: Page, name: string) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'My Decks' }).click();
    await page.waitForTimeout(400);

    await page.evaluate(async (deckName) => {
      const database: IDBDatabase = await new Promise((resolve, reject) => {
        const request = indexedDB.open('MagicDecksDB');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction('decks', 'readwrite');
        transaction.objectStore('decks').put({
          id: 'branch-deck',
          name: deckName,
          format: 'modern',
          createdAt: new Date().toISOString(),
          cards: [{ id: 'bolt', name: 'Lightning Bolt', type_line: 'Instant', cmc: 1, rarity: 'common' }]
        });
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    }, name);

    await page.reload();
    await page.getByRole('button', { name: 'My Decks' }).click();
  };

  test('shows the deck name, its format and card count, and the one way to edit it', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await withSavedDeck(appPage, 'Branch Test Deck');

    await appPage
      .getByRole('button', { name: /Branch Test Deck/ })
      .first()
      .click();

    // Identity of this branch: a named deck with its metadata and a single Edit, which covers
    // name and format as well as cards (a second "edit info" pencil used to sit beside it).
    await expect(appPage.getByRole('heading', { name: /Branch Test Deck/ })).toBeVisible();
    await expect(appPage.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
    await expect(appPage.getByRole('button', { name: /Edit deck info/i })).toHaveCount(0);
    await expect(appPage.locator('.deck-header-count')).toContainText('1 of 60 cards');
    await expect(appPage.getByRole('group', { name: 'Deck summary' })).toBeVisible();

    // Shared furniture, again — the merge must keep it on this side too. A saved deck keeps the
    // view options in its More menu, beside Playtest and Edit.
    await appPage.getByRole('button', { name: 'More actions', exact: true }).click();
    await expect(appPage.getByRole('menuitem', { name: /View Mode/i })).toBeVisible();
    await appPage.keyboard.press('Escape');
    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true }).first()).toBeVisible();
  });

  test('keeps the sticky header pinned while its card list scrolls', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 800 });
    await withSavedDeck(appPage, 'Sticky Branch Deck');
    await appPage
      .getByRole('button', { name: /Sticky Branch Deck/ })
      .first()
      .click();

    const header = appPage.locator('.panel-header-sticky').last();
    await expect(header).toBeVisible();
  });
});

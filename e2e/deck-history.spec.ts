import { expect, stubCard, test } from './fixtures';
import { seedDecks } from './seed';
import type { Page } from '@playwright/test';

const NOTES = 'Keep one-drops against control';

const storedDeck = (page: Page) =>
  page.evaluate(async () => {
    const database: IDBDatabase = await new Promise((resolve, reject) => {
      const request = indexedDB.open('MagicDecksDB');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const deck = await new Promise<{ cards: unknown[]; notes?: string }>((resolve, reject) => {
      const request = database.transaction('decks').objectStore('decks').get('seed-deck-0');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    database.close();
    return { cards: deck.cards.length, notes: deck.notes };
  });

/** A deck with notes, open in the editor with a second copy the first version does not have. */
async function editDeckWithNotes(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(page, ['Burn'], [stubCard()]);
  await page.reload();
  await page.getByRole('button', { name: /Burn/ }).first().click();

  await page.getByRole('tab', { name: 'Notes' }).click();
  await page.locator('.deck-notes-page').fill(NOTES);
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await page.getByRole('button', { name: 'Add a copy of Lightning Bolt' }).first().click();
  await expect.poll(() => storedDeck(page)).toEqual({ cards: 2, notes: NOTES });
}

async function restoreFirstVersion(page: Page) {
  await page.getByRole('button', { name: 'More actions' }).first().click();
  await page.getByRole('menuitem', { name: 'Version history' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Restore' }).last().click();
}

// A version keeps the cards, not the notes: restoring one must leave the deck's notes alone.
test.describe('restoring a version keeps the notes', () => {
  test('from the editor', async ({ appPage }) => {
    await editDeckWithNotes(appPage);
    await restoreFirstVersion(appPage);
    await expect.poll(() => storedDeck(appPage)).toEqual({ cards: 1, notes: NOTES });
  });

  test('from the saved deck', async ({ appPage }) => {
    await editDeckWithNotes(appPage);
    await appPage.getByRole('button', { name: 'Done' }).first().click();
    await expect(appPage).toHaveURL(/#decks\/seed-deck-0$/);
    await restoreFirstVersion(appPage);
    await expect.poll(() => storedDeck(appPage)).toEqual({ cards: 1, notes: NOTES });
  });
});

test('a version says what it changed before it is opened', async ({ appPage }) => {
  await editDeckWithNotes(appPage);
  // Closing the editor saves the version with the second copy.
  await appPage.getByRole('button', { name: 'Done' }).first().click();
  await appPage.getByRole('button', { name: 'More actions' }).first().click();
  await appPage.getByRole('menuitem', { name: 'Version history' }).click();
  await expect(appPage.getByRole('dialog').locator('.version-summary').first()).toHaveText('+1 Lightning Bolt');
});

test('a version saved with a name is listed by it, and an unchanged deck is not saved twice', async ({ appPage }) => {
  await editDeckWithNotes(appPage);
  await appPage.getByRole('button', { name: 'More actions' }).first().click();
  await appPage.getByRole('menuitem', { name: 'Version history' }).click();
  const dialog = appPage.getByRole('dialog');
  await dialog.getByLabel('Name this version').fill('before the tournament');
  await dialog.getByRole('button', { name: 'Save a version' }).click();
  await expect(dialog.getByText('before the tournament', { exact: true })).toBeVisible();

  await dialog.getByRole('button', { name: 'Save a version' }).click();
  await expect(dialog.getByRole('status')).toHaveText('No changes since the last version');
});

test('the notes buttons mark the words chosen, and undo takes the marks back', async ({ appPage }) => {
  await editDeckWithNotes(appPage);
  await appPage.getByRole('button', { name: 'Done' }).first().click();
  await appPage.getByRole('tab', { name: 'Notes' }).click();
  const page = appPage.locator('.deck-notes-page');
  await page.evaluate((field: HTMLTextAreaElement) => {
    field.focus();
    field.setSelectionRange(5, 14);
  });

  await appPage.getByRole('button', { name: 'Bold' }).click();
  await expect(page).toHaveValue('Keep **one-drops** against control');
  await appPage.getByRole('button', { name: 'List', exact: true }).click();
  await expect(page).toHaveValue('- Keep **one-drops** against control');

  await appPage.keyboard.press('ControlOrMeta+z');
  await appPage.keyboard.press('ControlOrMeta+z');
  await expect(page).toHaveValue(NOTES);
});

// Beside its buttons the summary kept a column one word wide, with a button over it.
test('a version is read across the whole row on a phone', async ({ appPage }) => {
  await editDeckWithNotes(appPage);
  await appPage.getByRole('button', { name: 'Done' }).first().click();
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.getByRole('button', { name: 'More', exact: true }).click();
  await appPage.getByRole('button', { name: 'Version history' }).click();
  const row = appPage.getByRole('dialog').getByRole('listitem').first();
  const summary = (await row.locator('.version-summary').boundingBox())!;
  const restore = (await row.getByRole('button', { name: 'Restore' }).boundingBox())!;
  expect(summary.width).toBeGreaterThan(250);
  expect(restore.y).toBeGreaterThanOrEqual(summary.y + summary.height - 1);
});

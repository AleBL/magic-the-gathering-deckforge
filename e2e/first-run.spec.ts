import { expect, test } from './fixtures';

/**
 * A first visit lands on the opening page: with no deck yet, it offers the three ways to start
 * one, a new deck, an imported list or a sample deck.
 */
test.describe('first run', () => {
  test.beforeEach(async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My decks' }).click();
    await expect(appPage.getByRole('heading', { name: 'Start a deck' }).first()).toBeVisible();
  });

  test('a new deck asks for its name and format', async ({ appPage }) => {
    await appPage
      .getByRole('button', { name: /^New deck/ })
      .last()
      .click();
    await expect(appPage.getByRole('dialog', { name: 'New deck' })).toBeVisible();
  });

  test('import a list opens an empty list', async ({ appPage }) => {
    await appPage.getByRole('button', { name: /^Import a list/ }).click();
    const dialog = appPage.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('textbox')).toHaveValue('');
  });

  test('the sample deck opens the import with a real list filled in', async ({ appPage }) => {
    await appPage.getByRole('button', { name: /^Try a sample deck/ }).click();
    const dialog = appPage.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('textbox')).toHaveValue(/4 Goblin Guide[\s\S]*20 Mountain/);
  });
});

test('a deck’s first cover takes its name and format as they are typed', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My decks' }).click();
  await appPage
    .getByRole('button', { name: /^New deck/ })
    .last()
    .click();
  const dialog = appPage.getByRole('dialog', { name: 'New deck' });
  const book = dialog.locator('.new-deck-book');
  await expect(book).toContainText('Your deck');
  await dialog.getByRole('textbox').fill('Dragons');
  await dialog.getByRole('radio', { name: /^Commander/ }).check();
  await expect(book).toContainText('Dragons');
  await expect(book).toContainText('Commander');
});

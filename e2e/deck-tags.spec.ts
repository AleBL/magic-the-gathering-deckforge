import { expect, test } from './fixtures';
import { seedDecks } from './seed';

test.describe('deck tags', () => {
  test('a tagged deck can be found through the tag filter', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My decks' }).click();
    await seedDecks(appPage, ['Burn', 'Control', 'Ramp']);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My decks' }).click();

    await appPage.getByRole('button', { name: /^More actions Burn$/ }).click();
    await appPage.getByRole('menuitem', { name: 'Edit tags' }).click();
    const dialog = appPage.getByRole('dialog', { name: 'Tags for Burn' });
    const field = dialog.getByLabel('New tag');
    // A comma makes the tag as Enter does, and a repeated one is dropped.
    await field.fill('Budget,  aggro, budget,');
    await expect(dialog.locator('.tag-chip:not([data-offered])')).toHaveText(['Budget', 'aggro']);
    await field.fill('Slow');
    await field.press('Enter');
    await dialog.getByRole('button', { name: 'Remove the tag Slow' }).click();
    await dialog.getByRole('button', { name: 'Save tags' }).click();
    await expect(dialog).toBeHidden();

    const filter = appPage.getByRole('group', { name: 'Filter by tag' });
    await filter.getByRole('button', { name: 'Budget' }).click();
    const list = appPage.locator('.deck-list-section');
    await expect(list.getByText('Burn', { exact: true })).toBeVisible();
    await expect(list.getByText('Control', { exact: true })).toBeHidden();

    // Another deck is offered the tags already in use.
    await filter.getByRole('button', { name: 'All' }).click();
    await appPage.getByRole('button', { name: /^More actions Control$/ }).click();
    await appPage.getByRole('menuitem', { name: 'Edit tags' }).click();
    const second = appPage.getByRole('dialog', { name: 'Tags for Control' });
    await second.getByRole('button', { name: 'aggro' }).click();
    await second.getByRole('button', { name: 'Save tags' }).click();
    await filter.getByRole('button', { name: 'aggro' }).click();
    await expect(list.getByText('Control', { exact: true })).toBeVisible();
    await expect(list.getByText('Ramp', { exact: true })).toBeHidden();

    // The tags survive a reload: they are stored with the deck.
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My decks' }).click();
    await expect(appPage.getByText('Budget, aggro')).toBeVisible();
  });

  test('the deck search finds a name typed without its accents', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My decks' }).click();
    await seedDecks(appPage, ['Dragões', 'Control', 'Ramp', 'Burn', 'Elves', 'Mill']);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My decks' }).click();

    await appPage.getByPlaceholder('Search decks').first().fill('dragoes');

    const list = appPage.locator('.deck-list-section');
    await expect(list.getByText('Dragões', { exact: true })).toBeVisible();
    await expect(list.getByText('Control', { exact: true })).toBeHidden();
  });
});

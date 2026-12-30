import { expect, test } from './fixtures';
import { ownFromSheet } from './seed';

/** Ownership is stored per printing and matched by oracle id; this drives the whole path. */
test.describe('collection filter on search', () => {
  test.beforeEach(async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeVisible();
  });

  test('defaults to showing everything', async ({ appPage }) => {
    // Scoped to the group: the rarity filter also offers an "All" option.
    const collection = appPage.getByRole('radiogroup', { name: 'Collection' });
    await expect(collection.getByRole('radio', { name: 'All' })).toHaveAttribute('aria-checked', 'true');
    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeVisible();
  });

  test('hides a card once it is owned and the filter asks for what is missing', async ({ appPage }) => {
    await ownFromSheet(appPage, 'Lightning Bolt');

    await appPage.getByRole('radiogroup', { name: 'Collection' }).getByRole('radio', { name: "Don't own" }).click();

    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeHidden();
  });

  test('keeps an owned card when the filter asks for what is owned', async ({ appPage }) => {
    await ownFromSheet(appPage, 'Lightning Bolt');

    await appPage.getByRole('radiogroup', { name: 'Collection' }).getByRole('radio', { name: 'Owned' }).click();

    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeVisible();
  });

  test('shows nothing under "owned" while the collection is empty', async ({ appPage }) => {
    await appPage.getByRole('radiogroup', { name: 'Collection' }).getByRole('radio', { name: 'Owned' }).click();

    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeHidden();
  });
});

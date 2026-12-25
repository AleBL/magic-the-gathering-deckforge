import { expect, stubCard, test } from './fixtures';

test.describe('collection quick add', () => {
  test('adds printings by set and number and names the ones it cannot find', async ({ appPage }) => {
    await appPage.route('**/api.scryfall.com/cards/collection*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          object: 'list',
          not_found: [{ set: 'mh3', collector_number: '999' }],
          data: [{ ...stubCard({ name: 'Lightning Bolt', id: 'mh3-bolt' }), set: 'mh3', collector_number: '123' }]
        })
      })
    );

    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My collection' }).click();

    // The quick add opens in a sheet from "Add cards" beside the totals.
    await appPage.getByRole('button', { name: 'Add cards' }).click();
    const field = appPage.getByLabel('Add by set and number');
    await field.fill('4 mh3 123');
    await field.press('Shift+Enter');
    await field.pressSequentially('mh3 999');
    // The typed codes are looked up before the press: a digit off is another card.
    const preview = appPage.locator('.quick-add-preview');
    await expect(preview.getByRole('listitem')).toHaveCount(2);
    await expect(preview).toContainText('Lightning Bolt');
    await expect(preview).toContainText('MH3 999 No card with that code and number');
    await appPage.getByRole('button', { name: 'Add', exact: true }).click();

    await expect(appPage.getByRole('status').filter({ hasText: 'Added 4 cards' })).toContainText('MH3 999');
    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true }).first()).toBeVisible();
  });
});

test('the quick add shows no preview while Scryfall is out of reach', async ({ appPage }) => {
  let asked = 0;
  await appPage.route('**/api.scryfall.com/cards/collection*', (route) => {
    asked += 1;
    return route.fulfill({ status: 503, body: '' });
  });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My collection' }).click();
  await appPage.getByRole('button', { name: 'Add cards' }).click();
  await appPage.getByLabel('Add by set and number').fill('mh3 123');
  await expect(appPage.locator('.quick-add-preview')).toBeVisible();
  await expect.poll(() => asked).toBeGreaterThan(0);
  await expect(appPage.locator('.quick-add-preview')).toHaveCount(0, { timeout: 20_000 });
});

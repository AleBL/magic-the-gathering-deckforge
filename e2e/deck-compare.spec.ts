import { expect, test } from './fixtures';
import { seedDecks } from './seed';

test.describe('deck comparison', () => {
  test('two saved decks open side by side from the library menu', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My decks' }).click();
    await seedDecks(appPage, ['Burn', 'Burn Budget']);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My decks' }).click();

    await appPage.getByRole('button', { name: /^More actions Burn$/ }).click();
    await appPage.getByRole('menuitem', { name: 'Compare with…' }).click();

    const dialog = appPage.getByRole('dialog', { name: 'Compare decks' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('combobox')).toHaveValue('seed-deck-1');
    await expect(dialog.getByRole('row', { name: /Cards/ })).toHaveText(/1\s*Cards\s*1/);
    // Both seeded decks hold the same single card, so it is the one card in common.
    await expect(dialog.getByText('1 card in common at the same count')).toBeVisible();

    await appPage.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

// The toolbar with these actions is hidden on a phone, and its menu left six of them out.
test('a phone reaches the open deck’s other actions from the page menu', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My decks' }).click();
  await seedDecks(appPage, ['Burn', 'Burn Budget']);
  await appPage.reload();
  await appPage.getByRole('button', { name: 'My decks' }).click();
  await appPage.getByText('Burn', { exact: true }).first().click();

  // Its button is at the top of the window; "More" opens it from the bar under the thumb.
  await appPage.locator('.deck-phone-actions').getByRole('button', { name: 'More' }).click();
  for (const name of ['Set cover', 'Edit tags', 'Duplicate deck']) {
    await expect(appPage.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await appPage.getByRole('button', { name: 'Compare with…', exact: true }).click();
  const dialog = appPage.getByRole('dialog', { name: 'Compare decks' });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((box) => box.scrollWidth <= box.clientWidth)).toBe(true);
});

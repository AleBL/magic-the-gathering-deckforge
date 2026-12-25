import { expect, test } from './fixtures';
import { seedDecks } from './seed';

test.describe('match log', () => {
  test('logged games turn into a win rate by matchup', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My decks' }).click();
    await seedDecks(appPage, ['Burn']);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My decks' }).click();
    await appPage.getByText('Burn', { exact: true }).first().click();
    await appPage.getByRole('tab', { name: /^Analysis$/ }).click();
    await appPage.getByRole('button', { name: 'Games', exact: true }).click();

    await expect(appPage.getByText(/No games logged yet/)).toBeVisible();
    await appPage.getByLabel('Opponent’s deck').fill('Mono-red');
    await appPage.getByRole('button', { name: 'I won' }).click();
    await appPage.getByLabel('Opponent’s deck').fill('mono-red');
    await appPage.getByRole('button', { name: 'I lost' }).click();

    const table = appPage.getByRole('table', { name: 'By matchup' });
    const row = table.locator('tbody tr').first();
    await expect(row).toContainText('Mono-red');
    await expect(row).toContainText('2');
    await expect(row).toContainText('50%');

    // One press logs a game, so one press takes back a slip.
    await appPage.getByRole('button', { name: 'We drew' }).click();
    await expect(appPage.locator('.match-seal')).toHaveCount(3);
    await appPage.getByRole('button', { name: 'Undo' }).last().click();
    await expect(appPage.locator('.match-seal')).toHaveCount(2);

    // Deleting is one click, so it can be taken back.
    await appPage
      .getByRole('button', { name: /^Delete/ })
      .first()
      .click();
    await expect(row).not.toContainText('50%');
    await appPage.getByRole('button', { name: 'Undo' }).last().click();
    await expect(row).toContainText('50%');

    // Stored with the deck: still there after a reload.
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My decks' }).click();
    await appPage.getByText('Burn', { exact: true }).first().click();
    await appPage.getByRole('tab', { name: /^Analysis$/ }).click();
    await appPage.getByRole('button', { name: 'Games', exact: true }).click();
    await expect(appPage.getByRole('table', { name: 'By matchup' })).toBeVisible();
  });
});

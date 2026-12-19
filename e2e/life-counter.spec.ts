import { expect, test } from './fixtures';

test.describe('life counter', () => {
  test('tracks life and commander damage and keeps the game after closing', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Profile & settings' }).click();
    await appPage.getByRole('menuitem', { name: 'Life counter' }).click();

    const counter = appPage.getByRole('dialog', { name: 'Life counter' });
    await expect(counter).toBeVisible();
    const first = counter.getByRole('region', { name: 'Player 1' });
    await expect(first.getByText('20', { exact: true })).toBeVisible();

    await counter.getByRole('button', { name: 'Player 1 gains 1 life' }).click();
    await expect(first.getByText('21', { exact: true })).toBeVisible();

    // Mid-game, a new setup waits for a yes instead of wiping the totals.
    await counter.getByRole('combobox').first().selectOption('4');
    const confirmRestart = counter.getByRole('group', { name: 'New game' });
    await expect(confirmRestart).toBeVisible();
    await expect(counter.getByRole('region')).toHaveCount(2);
    await confirmRestart.getByRole('button', { name: 'New game' }).click();
    await expect(confirmRestart).toBeHidden();

    // Nothing has moved in the new game yet, so this change applies straight away.
    await counter.getByRole('combobox').nth(1).selectOption('40');
    await expect(counter.getByRole('region')).toHaveCount(4);
    await counter.getByRole('button', { name: 'Player 2 takes 1 commander damage from Player 1' }).click();
    await expect(counter.getByRole('region', { name: 'Player 2' }).getByText('39', { exact: true })).toBeVisible();

    await appPage.keyboard.press('Escape');
    await expect(counter).toBeHidden();

    await appPage.getByRole('button', { name: 'Profile & settings' }).click();
    await appPage.getByRole('menuitem', { name: 'Life counter' }).click();
    await expect(appPage.getByRole('dialog', { name: 'Life counter' }).getByRole('region')).toHaveCount(4);
  });

  // A table of named players, a quick five on a held press, and the changes kept as runs.
  test('renames a player, moves five on a held press and keeps the run in the history', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Profile & settings' }).click();
    await appPage.getByRole('menuitem', { name: 'Life counter' }).click();
    const counter = appPage.getByRole('dialog', { name: 'Life counter' });

    await counter.getByRole('button', { name: 'Rename Player 2' }).click();
    await appPage.keyboard.press('ControlOrMeta+a');
    await appPage.keyboard.type('Ana');
    await appPage.keyboard.press('Enter');
    const ana = counter.getByRole('region', { name: 'Ana' });
    await expect(ana).toBeVisible();

    const lose = counter.getByRole('button', { name: 'Ana loses 1 life' });
    const box = (await lose.boundingBox())!;
    await appPage.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await appPage.mouse.down();
    await appPage.waitForTimeout(700);
    await appPage.mouse.up();
    await expect(ana.getByText('15', { exact: true })).toBeVisible();

    await lose.click();
    await counter.getByText('History', { exact: true }).click();
    await expect(counter.getByText('Ana: 20 → 14 (−6)')).toBeVisible();
  });
});

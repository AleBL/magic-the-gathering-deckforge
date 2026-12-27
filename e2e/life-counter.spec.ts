import type { Locator } from '@playwright/test';
import { expect, test } from './fixtures';
import { seedDecks } from './seed';

test.describe('life counter', () => {
  test('tracks life and commander damage and keeps the game after closing', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Profile & settings' }).click();
    await appPage.getByRole('button', { name: 'Life counter' }).click();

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

    // The old game's total is not a change to announce in the new one.
    await expect(counter.locator('.life-delta')).toHaveCount(0);
    // Nothing has moved in the new game yet, so this change applies straight away.
    // Brawl's 25 counts no commander damage (rule 903.12h).
    await counter.getByRole('combobox').nth(1).selectOption('25');
    await expect(counter.getByRole('region', { name: 'Player 2' }).getByText('25', { exact: true })).toBeVisible();
    await expect(counter.getByRole('button', { name: /commander damage/ })).toHaveCount(0);
    await counter.getByRole('combobox').nth(1).selectOption('40');
    await expect(counter.getByRole('region')).toHaveCount(4);
    await counter.getByRole('button', { name: 'Player 2 takes 1 commander damage from Player 1' }).click();
    await expect(counter.getByRole('region', { name: 'Player 2' }).getByText('39', { exact: true })).toBeVisible();

    await appPage.keyboard.press('Escape');
    await expect(counter).toBeHidden();

    await appPage.getByRole('button', { name: 'Profile & settings' }).click();
    await appPage.getByRole('button', { name: 'Life counter' }).click();
    await expect(appPage.getByRole('dialog', { name: 'Life counter' }).getByRole('region')).toHaveCount(4);
  });

  // A table of named players, a quick five on a held press, and the changes kept as runs.
  test('renames a player, moves five on a held press and keeps the run in the history', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Profile & settings' }).click();
    await appPage.getByRole('button', { name: 'Life counter' }).click();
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

  // WCAG 2.2 AA asks for 24px targets; the commander damage steppers were 22 by 14.
  test('every button is a target a thumb can hit', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Profile & settings' }).click();
    await appPage.getByRole('button', { name: 'Life counter' }).click();
    const counter = appPage.getByRole('dialog', { name: 'Life counter' });
    await counter.getByRole('combobox').first().selectOption('4');
    await counter.getByRole('combobox').nth(1).selectOption('40');
    await expect(counter.getByRole('region')).toHaveCount(4);

    const small = await counter
      .getByRole('region')
      .first()
      .getByRole('button')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => ({ name: button.getAttribute('aria-label'), box: button.getBoundingClientRect() }))
          .filter(({ box }) => box.width < 24 || box.height < 24)
          .map(({ name }) => name)
      );
    expect(small).toEqual([]);
  });

  // Four plaques shared the phone's height and each covered the end of the one above.
  test('a phone table of four reaches every counter', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 390, height: 844 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Profile & settings' }).click();
    await appPage.getByRole('button', { name: 'Life counter' }).click();
    const counter = appPage.getByRole('dialog', { name: 'Life counter' });
    await counter.getByRole('combobox').first().selectOption('4');
    await counter.getByRole('combobox').nth(1).selectOption('40');

    const first = counter.getByRole('region', { name: 'Player 1' });
    await first.getByRole('button', { name: 'Counters' }).click();
    await first
      .getByRole('button', { name: 'Player 1 takes 1 commander damage from Player 4' })
      .click({ timeout: 5000 });
    await expect(counter.getByRole('region', { name: 'Player 1' })).toContainText('39');
  });
});

test('the life counter draws who starts', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'Profile & settings' }).click();
  await appPage.getByRole('button', { name: 'Life counter' }).click();
  const counter = appPage.getByRole('dialog', { name: 'Life counter' });
  await counter.getByRole('combobox').first().selectOption('4');
  await counter.getByRole('button', { name: 'Draw who starts' }).click();
  const starter = counter.getByRole('region').filter({ hasText: 'Starts' });
  await expect(starter).toHaveCount(1);

  // Each player threw a D20 and the highest starts.
  const face = async (die: Locator) => Number((await die.getAttribute('aria-label'))!.replace('Rolled ', ''));
  const dice = counter.getByRole('img', { name: /^Rolled \d+$/ });
  await expect(dice).toHaveCount(4);
  const faces = await Promise.all((await dice.all()).map(face));
  expect(await face(starter.getByRole('img', { name: /^Rolled/ }))).toBe(Math.max(...faces));

  // The dice leave the table with the first change; who starts stays.
  await counter.getByRole('button', { name: 'Player 1 loses 1 life' }).click();
  await expect(dice).toHaveCount(0);
  await expect(starter).toHaveCount(1);
});

// The plaque in a deck's cover, chosen once: a new game and a new visit keep it.
test('a player’s deck dresses the plaque and stays for the next game', async ({ appPage }) => {
  const openCounter = async () => {
    await appPage.getByRole('button', { name: 'Profile & settings' }).click();
    await appPage.getByRole('button', { name: 'Life counter' }).click();
    return appPage.getByRole('dialog', { name: 'Life counter' });
  };
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My decks' }).click();
  await seedDecks(appPage, ['Burn', 'Elves']);
  await appPage.reload();

  const counter = await openCounter();
  const player = counter.getByRole('region', { name: 'Player 1' });
  await expect(player.locator('.life-art')).toHaveCount(0);
  await player.getByRole('combobox', { name: 'Player 1’s deck' }).selectOption('Burn');
  await expect(player.locator('.life-art img')).toHaveAttribute('src', /art_crop/);

  await counter.getByRole('button', { name: 'Player 1 loses 1 life' }).click();
  await counter.getByRole('button', { name: 'New game' }).click();
  await counter.getByRole('group', { name: 'New game' }).getByRole('button', { name: 'New game' }).click();
  await expect(player.getByText('20', { exact: true })).toBeVisible();
  await expect(player.locator('.life-art img')).toBeVisible();

  await appPage.reload();
  const again = (await openCounter()).getByRole('region', { name: 'Player 1' });
  await expect(again.locator('.life-art img')).toBeVisible();
  await again.getByRole('combobox', { name: 'Player 1’s deck' }).selectOption({ index: 0 });
  await expect(again.locator('.life-art')).toHaveCount(0);
});

test('a panel washes with the change, and stays still with the effects off', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'Profile & settings' }).click();
  await appPage.getByRole('button', { name: 'Life counter' }).click();
  const first = appPage.getByRole('region', { name: 'Player 1' });
  const wash = first.locator('.life-wash');

  await first.getByRole('button', { name: 'Player 1 loses 1 life' }).click();
  await expect(wash).toHaveAttribute('data-way', 'hit');
  await expect(wash).toHaveCount(0);
  await first.getByRole('button', { name: 'Player 1 gains 1 life' }).click();
  await expect(wash).toHaveAttribute('data-way', 'heal');

  await appPage.evaluate(() => (document.documentElement.dataset.visualEffects = 'off'));
  await first.getByRole('button', { name: 'Player 1 loses 1 life' }).click();
  await expect(wash).toBeHidden();
});

test('a player out of the game is told why, and the winner’s game goes to both decks’ logs', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My decks' }).click();
  await seedDecks(appPage, ['Burn', 'Elves']);
  await appPage.reload();
  await appPage.getByRole('button', { name: 'Profile & settings' }).click();
  await appPage.getByRole('button', { name: 'Life counter' }).click();
  const counter = appPage.getByRole('dialog', { name: 'Life counter' });
  const first = counter.getByRole('region', { name: 'Player 1' });
  const second = counter.getByRole('region', { name: 'Player 2' });
  await first.getByRole('combobox').selectOption({ label: 'Burn' });
  await second.getByRole('combobox').selectOption({ label: 'Elves' });

  const lose = second.getByRole('button', { name: 'Player 2 loses 1 life' });
  await lose.click();
  await lose.click();
  await expect(second.locator('.drama-words')).toHaveText('Lost 2');
  for (let i = 0; i < 18; i += 1) await lose.click();
  await expect(second).toContainText('Out of the game');
  await expect(second).toContainText('No life left');
  await expect(first).toContainText('Winner');

  const result = counter.getByRole('status').filter({ hasText: 'Player 1 won the game' });
  await result.getByRole('combobox', { name: 'Who started' }).selectOption({ label: 'Player 2' });
  await result.getByRole('button', { name: 'Add to the match log' }).click();
  await expect(result).toContainText('Kept in the match log of Burn and Elves');
  await counter.getByRole('button', { name: 'Close' }).first().click();

  await appPage.getByRole('button', { name: 'My decks' }).click();
  await appPage.getByText('Elves', { exact: true }).first().click();
  await appPage.getByRole('tab', { name: /^Analysis$/ }).click();
  await appPage.getByRole('button', { name: 'Games', exact: true }).click();
  const recent = appPage.getByRole('list', { name: 'Recent games' }).getByRole('listitem');
  await expect(recent).toHaveCount(1);
  await expect(recent).toContainText(/Loss.*Burn.*Started/);
});

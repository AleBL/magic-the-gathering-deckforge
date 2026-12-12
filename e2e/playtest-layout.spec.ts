import { expect, test } from './fixtures';

/**
 * Playing a card from the hand is the main interaction of the simulator, so the hand has to
 * be on screen without scrolling at a common laptop size. It used to sit below the fold at
 * 1440x900, under a battlefield that took the whole height.
 */
test.describe('playtest layout', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('the hand is visible without scrolling at 1280x720', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
    await appPage.getByRole('button', { name: 'Search', exact: true }).click();
    await appPage.getByRole('button', { name: /^Add .+ to / }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await appPage
      .getByRole('button', { name: /playtest/i })
      .first()
      .click();

    const simulator = appPage.getByRole('dialog', { name: /playtest/i });
    await expect(simulator).toBeVisible();

    const handLabel = simulator.getByText(/^Hand \(\d+\)$/);
    await expect(handLabel).toBeVisible();
    const handCard = simulator.getByRole('img', { name: 'Lightning Bolt' }).first();
    await expect(handCard).toBeVisible();

    const box = await handCard.boundingBox();
    expect(box, 'the card in hand has no layout box').not.toBeNull();
    expect(box!.y + box!.height, 'the card in hand ends below the window').toBeLessThanOrEqual(720);
  });

  // The card menu (counters, face down, zone moves) closed only on Escape or on one of its own
  // items: a click on the table left "+1 counter" floating over it.
  test('a card menu on the battlefield closes on a click elsewhere', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
    await appPage.getByRole('button', { name: 'Search', exact: true }).click();
    await appPage.getByRole('button', { name: /^Add .+ to / }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await appPage
      .getByRole('button', { name: /playtest/i })
      .first()
      .click();

    const simulator = appPage.getByRole('dialog', { name: /playtest/i });
    const keep = simulator.getByRole('button', { name: 'Keep hand' });
    if (await keep.isVisible()) await keep.click();
    await simulator.getByRole('button', { name: 'Lightning Bolt' }).first().click();

    const onBattlefield = simulator.getByRole('button', { name: 'Lightning Bolt' }).first();
    await onBattlefield.click({ button: 'right' });
    const addCounter = appPage.getByRole('button', { name: '+1 counter' });
    await expect(addCounter).toBeVisible();

    await simulator.getByText('Battlefield', { exact: true }).click();
    await expect(addCounter).toBeHidden();
  });
});

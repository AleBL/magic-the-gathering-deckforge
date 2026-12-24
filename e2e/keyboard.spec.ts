import { expect, mockScryfall, stubCard, test } from './fixtures';
import type { Page } from '@playwright/test';

/** Puts one card in the deck and opens the deck tab. */
async function withOneCardDeck(page: Page) {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
  await page.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
  await page.getByRole('button', { name: /^Add .+ to / }).click();
  await page.getByRole('button', { name: 'My Decks' }).click();
}

/** Where focus currently is, as a readable tag + label, for failure messages. */
async function focusDescription(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return 'body (nothing focused)';
    const label = el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 30) || '';
    return `${el.tagName.toLowerCase()}${label ? ` "${label}"` : ''}`;
  });
}

test.describe('keyboard access', () => {
  test('the playtest simulator keeps Tab inside itself', async ({ appPage }) => {
    await withOneCardDeck(appPage);
    await appPage
      .getByRole('button', { name: /playtest/i })
      .first()
      .click();

    const simulator = appPage.getByRole('dialog', { name: /playtest/i });
    await expect(simulator).toBeVisible();

    for (let i = 0; i < 20; i += 1) {
      await appPage.keyboard.press('Tab');
      const escaped = await simulator.evaluate((el) => !el.contains(document.activeElement));
      if (escaped) {
        throw new Error(`focus left the simulator after ${i + 1} Tab presses, onto ${await focusDescription(appPage)}`);
      }
    }
  });

  // A trap inside a trap: a keyboard deadlock here would be worse than no trap at all.
  test('a dialog opened inside the simulator traps focus in turn, and returns it', async ({ appPage }) => {
    await withOneCardDeck(appPage);
    await appPage
      .getByRole('button', { name: /playtest/i })
      .first()
      .click();

    const simulator = appPage.getByRole('dialog', { name: /playtest/i });
    await expect(simulator).toBeVisible();

    await appPage
      .getByRole('button', { name: /shortcuts/i })
      .first()
      .click();
    const overlay = appPage.getByRole('dialog', { name: /shortcut/i });
    await expect(overlay).toBeVisible();

    for (let i = 0; i < 8; i += 1) {
      await appPage.keyboard.press('Tab');
      const escaped = await overlay.evaluate((el) => !el.contains(document.activeElement));
      expect(escaped, `focus left the shortcuts overlay after ${i + 1} Tab presses`).toBe(false);
    }

    // Escape must dismiss it and hand focus back to the simulator, not the page.
    await appPage.keyboard.press('Escape');
    await expect(overlay).toBeHidden();
    const backInside = await simulator.evaluate((el) => el.contains(document.activeElement));
    expect(backInside, 'focus did not return to the simulator after closing the inner dialog').toBe(true);

    // With nothing open above it, Escape closes the simulator itself, like its close button.
    // The docked game log takes Escape first while it is open or still animating out.
    await expect(async () => {
      await appPage.keyboard.press('Escape');
      await expect(simulator).toBeHidden({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
  });

  // Skip link, arrows, Enter, + and −: a search and its deck without a mouse.
  test('the search results are walked with the arrows and add to the deck with + and −', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await mockScryfall(appPage, [stubCard(), stubCard({ name: 'Shock' }), stubCard({ name: 'Fireblast' })]);
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('r');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    const shock = appPage.getByRole('button', { name: 'Shock', exact: true });
    await expect(shock).toBeVisible();

    const skip = appPage.getByRole('button', { name: /^Skip to the cards/ });
    await skip.focus();
    await expect(skip).toBeVisible();
    await appPage.keyboard.press('Enter');
    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeFocused();

    await appPage.keyboard.press('ArrowRight');
    await expect(shock).toBeFocused();
    await appPage.keyboard.press('+');
    await appPage.keyboard.press('+');
    const inDeck = appPage.locator('.card-add-stepper');
    await expect(inDeck).toContainText('2');
    await appPage.keyboard.press('-');
    await expect(inDeck).toContainText('1');
    await expect(shock).toBeFocused();

    await appPage.keyboard.press('Enter');
    await expect(appPage.getByRole('dialog', { name: /Shock/ })).toBeVisible();
  });
});

test("a card's sheet walks the results it was opened from", async ({ appPage }) => {
  await mockScryfall(appPage, [stubCard({ name: 'Lightning Bolt' }), stubCard({ name: 'Goblin Guide' })]);
  await appPage.goto('/');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('red');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
  await appPage.getByRole('button', { name: 'Lightning Bolt', exact: true }).click();

  const sheet = appPage.getByRole('dialog');
  await expect(sheet.getByText('1 of 2').filter({ visible: true })).toBeVisible();
  await appPage.keyboard.press('ArrowRight');
  await expect(sheet.getByRole('heading', { name: 'Goblin Guide' }).first()).toBeVisible();
  await expect(sheet.getByText('2 of 2').filter({ visible: true })).toBeVisible();
});

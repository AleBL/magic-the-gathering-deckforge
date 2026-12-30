import type { Page } from '@playwright/test';
import { expect, stubCard, test } from './fixtures';
import { seedDecks } from './seed';

const copies = (count: number, card: object) => Array.from({ length: count }, () => card);

/** Red leads by far, so white's rows are the short ones the chart used to leave unnamed. */
const BOROS = [
  ...copies(4, { ...stubCard({ name: 'Goblin Guide', typeLine: 'Creature — Goblin Scout' }), mana_cost: '{R}' }),
  ...copies(2, {
    ...stubCard({ name: 'Isamaru, Hound of Konda', typeLine: 'Legendary Creature — Dog', colors: ['W'] }),
    mana_cost: '{W}'
  }),
  {
    ...stubCard({ name: 'Ragavan, Nimble Pilferer', typeLine: 'Legendary Creature — Monkey Pirate' }),
    mana_cost: '{R}',
    prices: { usd: '60.00', eur: '55.00' }
  },
  ...copies(3, { ...stubCard({ name: 'Mountain', typeLine: 'Basic Land — Mountain', cmc: 0 }), mana_cost: '' }),
  ...copies(3, { ...stubCard({ name: 'Plains', typeLine: 'Basic Land — Plains', cmc: 0 }), mana_cost: '' })
];

async function openAnalysis(page: Page, chapter: string) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'My Decks' }).click();
  // Dexie must create the stores before the seed can write to them.
  await expect(page.getByRole('heading', { name: /Open a deck|Saved decks/ }).first()).toBeVisible();
  await seedDecks(page, ['Boros'], BOROS);
  await page.reload();
  await page.getByRole('button', { name: 'My Decks' }).click();
  await page.locator('.deck-box').first().click();
  await page.getByRole('tab', { name: 'Analysis' }).click();
  // The diagnosis links to the same chapters from its advice.
  await page
    .getByRole('navigation', { name: 'Parts of the analysis' })
    .getByRole('button', { name: chapter, exact: true })
    .click();
}

test.describe('deck analysis', () => {
  // The preview was mounted for the Cards page only, though these rows report the same hover.
  test('a card in the filtered list opens its preview under the mouse', async ({ appPage }) => {
    await openAnalysis(appPage, 'Curve and colours');
    await appPage.getByRole('listitem').filter({ hasText: 'Red' }).click();

    const row = appPage.locator('[data-deck-card-id]').filter({ hasText: 'Goblin Guide' });
    await row.scrollIntoViewIfNeeded();
    await row.hover();
    await expect(appPage.locator('.floating-card-preview img')).toHaveAttribute('alt', 'Goblin Guide');

    await appPage.mouse.move(5, 5);
    await expect(appPage.locator('.floating-card-preview')).toHaveCount(0);
  });

  // The chart it replaces set mana symbols beside lands, so every color of every deck looked short.
  test('the mana base says how many lands each color has and lacks', async ({ appPage }) => {
    await openAnalysis(appPage, 'Mana base');
    const rows = appPage.getByRole('region', { name: 'Lands for each color' }).getByRole('listitem');
    await expect(rows).toHaveCount(2);
    await expect(rows.filter({ hasText: 'White' })).toContainText(/Has 3, asks for 6.*3 short/);
    await expect(rows.filter({ hasText: 'Red' })).toContainText(/Has 3, asks for \d+/);
  });

  test('the curve keeps its color and type charts beside it', async ({ appPage }) => {
    await openAnalysis(appPage, 'Curve and colours');
    for (const name of ['Mana curve', 'Color distribution', 'Card types breakdown']) {
      await expect(appPage.getByRole('heading', { name })).toBeVisible();
    }
  });

  test('the most valuable cards lead with the dearest, its name in full', async ({ appPage }) => {
    await openAnalysis(appPage, 'Price and rarity');
    const first = appPage.locator('.value-rows > li').first();
    await expect(first).toContainText('$60.00');
    const name = first.locator('.value-row-name');
    await expect(name).toHaveText('Ragavan, Nimble Pilferer');
    expect(await name.evaluate((text) => text.scrollWidth <= text.clientWidth)).toBe(true);
  });
});

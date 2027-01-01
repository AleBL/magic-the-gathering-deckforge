import type { Page } from '@playwright/test';
import { expect, stubCard, test } from './fixtures';
import { seedDecks } from './seed';

const LEGAL_DECK = Array.from({ length: 12 }, (_, index) =>
  stubCard({ id: `card-${index}`, name: `Goblin ${index}`, typeLine: 'Creature — Goblin' })
);

async function openMyDecks(page: Page, cards: object[] = LEGAL_DECK, names = ['Burn', 'Elves']) {
  await page.goto('/');
  await page.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(page, names, cards);
  await page.reload();
}

test('a control says its name in the app own label, to the mouse and to the keyboard', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await openMyDecks(appPage);
  await appPage.locator('.deck-box-open').first().click();
  const piles = appPage.getByRole('radio', { name: 'Piles' });
  // The page takes no pointer while the cover grows into its header.
  await expect(async () => {
    await appPage.mouse.move(700, 700);
    await piles.hover();
    await expect(appPage.locator('.tip')).toHaveText('Piles', { timeout: 1000 });
  }).toPass();
  await appPage.mouse.move(700, 700);
  await expect(appPage.locator('.tip')).toHaveCount(0);
  await expect(piles).toHaveAttribute('title', 'Piles');
});

test('the four card sizes are drawn as cards that grow, under their name', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await appPage.goto('/');
  const sizes = appPage.getByRole('radiogroup', { name: 'Card size' });
  await expect(appPage.getByText('Card size', { exact: true })).toBeVisible();
  const heights = await sizes
    .locator('svg')
    .evaluateAll((all) => all.map((mark) => mark.getBoundingClientRect().height));
  expect(heights).toHaveLength(4);
  for (const index of [1, 2, 3]) expect(heights[index] - heights[index - 1]).toBeGreaterThanOrEqual(4);

  const width = () =>
    appPage
      .locator('.card-image-button')
      .first()
      .evaluate((card) => card.getBoundingClientRect().width);
  const before = await width();
  await sizes.getByRole('radio', { name: 'Extra large' }).click();
  await expect.poll(width).toBeGreaterThan(before);
});

for (const [where, viewport] of [
  ['the phone', { width: 390, height: 844 }],
  ['the filter button', { width: 1100, height: 800 }]
] as const) {
  test(`the number of filters sits in the middle of its badge on ${where}`, async ({ appPage }) => {
    await appPage.setViewportSize(viewport);
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Advanced filters' }).locator('visible=true').first().click();
    await appPage.getByRole('radiogroup', { name: 'Rarity' }).getByRole('radio').nth(2).click();
    const badge = appPage.locator('button .filter-count').locator('visible=true').first();
    await expect(badge).toHaveText('1');
    const box = await badge.evaluate((el) => {
      const text = document.createRange();
      text.selectNodeContents(el);
      const [outer, inner] = [el.getBoundingClientRect(), text.getBoundingClientRect()];
      return {
        height: outer.height,
        dx: Math.abs(outer.x + outer.width / 2 - inner.x - inner.width / 2),
        dy: Math.abs(outer.y + outer.height / 2 - inner.y - inner.height / 2)
      };
    });
    expect(box.height).toBeGreaterThanOrEqual(24);
    expect(box.dx).toBeLessThan(1.5);
    expect(box.dy).toBeLessThan(1.5);
  });
}

test('a search with no cards says so and drops the filters in one press', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await appPage.route('**/api.scryfall.com/cards/search*', (route) =>
    route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ object: 'error', status: 404, code: 'not_found' })
    })
  );
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'Creature', exact: true }).first().click();
  await appPage.getByPlaceholder('Search cards...').fill('zzz');
  await appPage.keyboard.press('Enter');
  await expect(appPage.getByText('No results found for “zzz”')).toBeVisible();
  await appPage.getByRole('button', { name: 'Search without the filters' }).click();
  await expect(appPage.getByRole('button', { name: 'Creature', exact: true }).first()).toHaveAttribute(
    'aria-pressed',
    'false'
  );
});

test('a saved deck offers its next steps without covering its picture', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await openMyDecks(appPage);
  await appPage.locator('.deck-box-open').first().click();
  const row = appPage.locator('.deck-box-entry').filter({ hasText: 'Elves' });
  await row.hover();
  await expect(row.getByRole('button', { name: 'Edit Elves' })).toBeVisible();
  const covered = await row.evaluate((entry) => {
    const area = (selector: string) => {
      const { width, height } = entry.querySelector(selector)!.getBoundingClientRect();
      return width * height;
    };
    return area('.deck-box-menu') / area('.deck-box-art');
  });
  expect(covered).toBeLessThan(0.25);

  await row.getByRole('button', { name: 'Playtest Elves' }).click();
  await expect(appPage.getByRole('dialog', { name: /playtest/i })).toBeVisible();
});

test('what the deck lacks is a button with room around its words', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await openMyDecks(appPage);
  await appPage.locator('.deck-box-open').first().click();
  const shopping = appPage.locator('.notice-action');
  await expect(shopping).toBeVisible();
  const room = await shopping.evaluate((button) => {
    const { paddingLeft, paddingRight } = getComputedStyle(button);
    return {
      height: button.getBoundingClientRect().height,
      side: Math.min(parseFloat(paddingLeft), parseFloat(paddingRight))
    };
  });
  expect(room.height).toBeGreaterThanOrEqual(36);
  expect(room.side).toBeGreaterThanOrEqual(12);
});

for (const width of [700, 1440]) {
  test(`the More menu shows its groups inside a ${width}px window and follows the arrows`, async ({ appPage }) => {
    await appPage.setViewportSize({ width, height: 844 });
    await openMyDecks(appPage);
    await appPage.locator('.deck-box-open').locator('visible=true').first().click();
    await appPage.getByRole('button', { name: 'More actions', exact: true }).locator('visible=true').first().click();
    const menu = appPage.locator('.deck-menu');
    await expect(menu.getByRole('group').first()).toBeVisible();
    const items = menu.getByRole('menuitem');
    await expect(items.first()).toBeFocused();
    await appPage.keyboard.press('ArrowDown');
    await expect(items.nth(1)).toBeFocused();
    await appPage.keyboard.press('End');
    await expect(items.last()).toBeFocused();
    await expect
      .poll(() =>
        menu.evaluate((el) => {
          const { left, right } = el.getBoundingClientRect();
          return left >= 0 && right <= document.documentElement.clientWidth;
        })
      )
      .toBe(true);
  });
}

for (const width of [1280, 1366, 1600, 1800]) {
  test(`the open deck's views stay clear of its figures at ${width}px, at every text size`, async ({ appPage }) => {
    await appPage.setViewportSize({ width, height: 900 });
    await openMyDecks(appPage);
    await appPage.locator('.deck-box-open').first().click();
    await expect(appPage.locator('.deck-facts')).toBeVisible();
    for (const size of ['sm', 'md', 'lg', 'xl', '2xl']) {
      const overlap = await appPage.evaluate((text) => {
        document.documentElement.dataset.text = text;
        const plate = document.querySelector('.deck-facts')!.getBoundingClientRect();
        return [...document.querySelectorAll('.panel-header-controls > *')]
          .map((el) => el.getBoundingClientRect())
          .filter((box) => box.width > 0 && box.right > plate.left && box.bottom > plate.top).length;
      }, size);
      expect(overlap, `text size ${size}`).toBe(0);
    }
  });
}

test("a figure in the open deck's header opens its chapter of the analysis", async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await openMyDecks(appPage);
  await appPage.locator('.deck-box-open').first().click();
  await appPage.locator('.deck-facts-figures > button').first().click();
  await expect(appPage.locator('.analysis-chapters')).toBeVisible();
});

test('the commander waits outside the library, is cast, and comes back from the graveyard', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  const commander = {
    ...stubCard({ id: 'boss', name: 'Goblin Boss', typeLine: 'Legendary Creature — Goblin' }),
    isCommander: true
  };
  await openMyDecks(appPage, [...LEGAL_DECK, commander], ['Goblins']);
  await appPage.locator('.deck-box-open').first().click();
  await appPage
    .getByRole('button', { name: /playtest/i })
    .locator('visible=true')
    .first()
    .click();
  const table = appPage.getByRole('dialog', { name: /playtest/i });
  await table.getByRole('button', { name: 'Keep' }).click();
  const zone = table.getByRole('group', { name: 'Command zone' });
  await zone.getByRole('button', { name: 'Cast Goblin Boss' }).click();
  await expect(zone.getByRole('button')).toHaveCount(0);

  const onTable = table.locator('[data-battlefield-card], .battlefield').getByRole('img', { name: 'Goblin Boss' });
  await onTable.first().click({ button: 'right' });
  await appPage.getByRole('button', { name: 'To the command zone' }).click();
  await expect(zone.getByRole('button', { name: 'Cast Goblin Boss' })).toBeVisible();

  await appPage.keyboard.press('f');
  await expect(appPage.getByRole('dialog', { name: /token/i })).toBeVisible();
});

test('the visual effects are turned off from the settings, and stay off', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'Profile & settings' }).click();
  const effects = appPage.getByRole('switch', { name: 'Visual effects' });
  await expect(effects).toBeChecked();
  await effects.click();
  await expect(effects).not.toBeChecked();
  await expect(appPage.locator('html')).toHaveAttribute('data-visual-effects', 'off');
  await appPage.reload();
  await expect(appPage.locator('html')).toHaveAttribute('data-visual-effects', 'off');
});

test('the switch keeps its mark centred at every window size, on and off', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'Profile & settings' }).click();
  const effects = appPage.getByRole('switch', { name: 'Visual effects' });
  // Off first: without the effects the mark jumps, so there is no slide to wait for.
  for (const on of [false, true]) {
    await effects.click();
    await expect(effects).toBeChecked({ checked: on });
    for (const width of [390, 1366, 1536, 1920, 2560]) {
      await appPage.setViewportSize({ width, height: 900 });
      // The gaps over, under and at the end it rests on are one and the same.
      const spread = () =>
        effects.evaluate((row, isOn) => {
          const track = row.querySelector('.switch')!.getBoundingClientRect();
          const mark = row.querySelector('.switch-thumb')!.getBoundingClientRect();
          const gaps = [
            mark.top - track.top,
            track.bottom - mark.bottom,
            isOn ? track.right - mark.right : mark.left - track.left
          ];
          return Math.max(...gaps) - Math.min(...gaps);
        }, on);
      await expect.poll(spread, { message: `${width}px, ${on ? 'on' : 'off'}` }).toBeLessThan(0.5);
    }
  }
});

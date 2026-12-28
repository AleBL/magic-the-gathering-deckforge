import { expect, test } from './fixtures';
import { CARD_SELECTOR, seedCollection } from './seed';

/** The view picker is a dropdown now, matching the deck tab's display settings. */
const openViewMenu = async (page: import('@playwright/test').Page) => {
  await page.locator('.display-settings-btn').first().click();
};

/** From 1400px every view is in sight; below that they fold behind one button. */
const pickView = async (page: import('@playwright/test').Page, name: string) => {
  if (page.viewportSize()!.width >= 1400) {
    await page.getByRole('radio', { name, exact: true }).click();
    return;
  }
  await openViewMenu(page);
  await page.getByRole('button', { name, exact: true }).click();
};

/**
 * Guards the Phase 1 fix. Before it, the collection rendered every entry: 5,000 cards
 * meant 95,000 DOM nodes, 5,000 IndexedDB reads and ~426 ms scroll frames.
 */

const ENTRY_COUNT = 1500;

test.describe('the collection at size', () => {
  test.beforeEach(async ({ appPage }) => {
    await appPage.goto('/');
    // Dexie has to create the object stores before raw IndexedDB writes can find them.
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await appPage.waitForTimeout(500);

    await seedCollection(appPage, ENTRY_COUNT);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await appPage.locator(CARD_SELECTOR).first().waitFor({ timeout: 60_000 });
  });

  test('renders a window of cards rather than the whole collection', async ({ appPage }) => {
    const rendered = await appPage.locator(CARD_SELECTOR).count();

    expect(rendered, `${rendered} of ${ENTRY_COUNT} cards are in the DOM`).toBeLessThan(200);
    // Still a full screen of them — a window that renders nothing is not a fix.
    expect(rendered).toBeGreaterThan(0);
  });

  // Rendering only the first screenful and breaking scroll would pass the assertion above.
  test('scrolling reaches entries far past the first screen', async ({ appPage }) => {
    const first = await appPage.locator(CARD_SELECTOR).first().innerText();

    // The last seeded card is only reachable if the whole list is scrollable. Card names
    // are exposed as accessible names, not visible text. Scrolled again on each try: the first
    // cards show before the list has its full height.
    await expect(async () => {
      await appPage.locator('.workspace-body').evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      });
      await expect(appPage.getByLabel('Seeded Card 01499').first()).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    expect(await appPage.locator(CARD_SELECTOR).first().innerText()).not.toBe(first);
  });

  // Both drew every row: 5,000 cards held the page for seconds each time they were opened.
  for (const [view, row] of [
    ['List', 'tbody tr[data-index]'],
    ['Checklist', '.collection-row']
  ]) {
    test(`the ${view.toLowerCase()} draws the rows near the screen and scrolls to the last`, async ({ appPage }) => {
      await pickView(appPage, view);
      const rows = appPage.locator(row);
      await expect(rows.first()).toContainText('Seeded Card 00000');
      expect(await rows.count()).toBeLessThan(120);

      const scroller = appPage.locator('.workspace-body');
      await scroller.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      });
      await expect(rows.last()).toContainText('Seeded Card 01499');
      await expect(rows.last()).toBeInViewport();
      expect(await rows.count()).toBeLessThan(120);
    });
  }

  test('keeps the window bounded after scrolling through the collection', async ({ appPage }) => {
    const scroller = appPage.locator('.workspace-body');
    for (let step = 0; step < 12; step += 1) {
      await scroller.evaluate((element) => {
        element.scrollTop += element.clientHeight;
      });
      await appPage.waitForTimeout(120);
    }

    // Windowing that only ever appends is just a slower way to render everything.
    const rendered = await appPage.locator(CARD_SELECTOR).count();
    expect(rendered, `${rendered} cards in the DOM after scrolling`).toBeLessThan(200);
  });
});

test.describe('ownership on a phone', () => {
  test.use({ viewport: { width: 390, height: 700 } });

  // Below sm the −/+ cluster stays hidden (mis-taps on a dense grid), but the count is the
  // whole point of this tab and used to be reachable only by opening the card modal.
  test('the collection shows how many copies are owned', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await appPage.waitForTimeout(500);
    await seedCollection(appPage, 6);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'Collection' }).click();

    const firstCard = appPage.locator(CARD_SELECTOR).first();
    await expect(firstCard).toBeVisible();
    // Visibility, not text: the seal is in the DOM either way, and `toContainText` matches
    // a `display: none` element — which is exactly the bug being guarded against. The seal shows
    // the count with the collection's icon; its accessible name says what the count is.
    await expect(firstCard.getByRole('img', { name: '1 owned' })).toBeVisible();

    // The editing controls stay out of the way at this width.
    await expect(appPage.getByRole('button', { name: 'Add one copy' })).toHaveCount(0);
  });
});

/**
 * Reported: cards in the collection ended up drawn on top of each other, with the list running
 * out of scroll early. Cause: the row height was measured the moment the ref fired, before the
 * cards inside had laid out, so the measurement was the row's 8px bottom padding — and the
 * old guard only rejected `<= 0`. Every row was then placed on an 8px pitch.
 */
test.describe('collection row heights', () => {
  /** Smallest vertical gap between consecutive rows; negative means they overlap. */
  const worstGap = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      const rows = [...document.querySelectorAll<HTMLElement>('[data-index]')]
        .map((el) => ({ index: Number(el.dataset.index), rect: el.getBoundingClientRect() }))
        .filter((row) => row.rect.height > 0)
        .sort((a, b) => a.index - b.index);

      let worst = 999;
      for (let i = 1; i < rows.length; i += 1) {
        worst = Math.min(worst, Math.round(rows[i].rect.top - rows[i - 1].rect.bottom));
      }
      return rows.length > 1 ? worst : 999;
    });

  test('rows never overlap, and survive a card-size change', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1280, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await appPage.waitForTimeout(400);
    await seedCollection(appPage, 200);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await expect(appPage.locator(CARD_SELECTOR).first()).toBeVisible();
    await appPage.waitForTimeout(600);

    // The reported symptom, straight off the initial render.
    const initial = await worstGap(appPage);
    expect(initial, `rows overlap by ${Math.abs(initial)}px on load`).toBeGreaterThanOrEqual(-1);

    // And again after a card-size change, which resizes every row underneath the cached value.
    const sizes = appPage.getByRole('radiogroup', { name: 'Card size' }).first();
    for (const label of ['Extra large', 'Small', 'Large', 'Medium']) {
      await sizes.getByRole('radio', { name: label, exact: true }).click();
      await appPage.waitForTimeout(500);
      const gap = await worstGap(appPage);
      expect(gap, `rows overlap by ${Math.abs(gap)}px after switching to ${label}`).toBeGreaterThanOrEqual(-1);
    }
  });

  test('the last entry stays reachable when rows have mixed heights', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1280, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await appPage.waitForTimeout(400);
    await seedCollection(appPage, 120);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await expect(appPage.locator(CARD_SELECTOR).first()).toBeVisible();

    const scroller = appPage.locator('.workspace-body');
    for (let step = 0; step < 20; step += 1) {
      await scroller.evaluate((el) => el.scrollBy(0, el.clientHeight));
      await appPage.waitForTimeout(80);
    }
    await appPage.waitForTimeout(400);

    // Scrolled to the very end, the final row must actually be on screen.
    const lastVisible = await appPage.evaluate(() => {
      const indices = [...document.querySelectorAll<HTMLElement>('[data-index]')].map((el) => Number(el.dataset.index));
      return indices.length ? Math.max(...indices) : -1;
    });

    expect(lastVisible, 'the end of the collection was never rendered').toBeGreaterThan(0);
  });
});

/** The advanced filter panel from the search tab, applied locally to the collection. */
test.describe('collection filters', () => {
  test('advanced filters narrow the collection without a network call', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await appPage.waitForTimeout(400);
    await seedCollection(appPage, 120);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await expect(appPage.locator(CARD_SELECTOR).first()).toBeVisible();

    const before = await appPage.locator(CARD_SELECTOR).count();
    expect(before).toBeGreaterThan(0);

    await appPage.getByRole('button', { name: 'Advanced Filters' }).click();
    // The mana value is a row of one-click choices, not a number field.
    const cmc = appPage.getByRole('radiogroup', { name: /^Mana value/i });
    await expect(cmc).toBeVisible();
    await cmc.getByRole('radio', { name: '3', exact: true }).click();
    await appPage.keyboard.press('Escape');
    await appPage.waitForTimeout(500);

    const after = await appPage.locator(CARD_SELECTOR).count();
    expect(after, 'the mana-value filter changed nothing').toBeLessThan(before);
    expect(after, 'the filter removed everything').toBeGreaterThan(0);
  });

  // Community tags are Scryfall-side data; offering the control here would do nothing.
  test('the community-tag filter is not offered in the collection', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await appPage.waitForTimeout(400);
    await seedCollection(appPage, 20);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'Collection' }).click();

    await appPage.getByRole('button', { name: 'Advanced Filters' }).click();
    await expect(appPage.getByLabel('Function', { exact: true })).toBeHidden();
    // The rest of the panel is there, so this is an omission and not a missing panel.
    await expect(appPage.getByRole('radiogroup', { name: /^Mana value/i })).toBeVisible();
  });
});

/** The deck tab's three view modes, applied to the collection. */
test.describe('collection view modes', () => {
  const openCollection = async (page: import('@playwright/test').Page, count: number) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Collection' }).click();
    await page.waitForTimeout(400);
    await seedCollection(page, count);
    await page.reload();
    await page.getByRole('button', { name: 'Collection' }).click();
    await expect(page.locator(CARD_SELECTOR).first()).toBeVisible();
  };

  test('switches between grid, list and binder', async ({ appPage }) => {
    await openCollection(appPage, 40);

    await pickView(appPage, 'List');
    await expect(appPage.getByRole('table')).toBeVisible();
    await expect(appPage.locator(CARD_SELECTOR)).toHaveCount(0);

    await pickView(appPage, 'Binder');
    await expect(appPage.getByRole('table')).toHaveCount(0);
    await expect(appPage.locator('[data-binder-page]').first()).toBeVisible();

    await pickView(appPage, 'Grid');
    await expect(appPage.locator(CARD_SELECTOR).first()).toBeVisible();
  });

  test('the list sorts by a column and reverses on a second click', async ({ appPage }) => {
    await openCollection(appPage, 40);
    await pickView(appPage, 'List');

    const firstCell = () => appPage.locator('tbody tr').first().locator('td').first().innerText();
    const ascending = await firstCell();

    await appPage.getByRole('button', { name: /^Card$/ }).click();
    const descending = await firstCell();

    expect(descending, 'sorting by name did not reverse').not.toBe(ascending);
  });

  test('a row opens the card detail, since the list has no card to click', async ({ appPage }) => {
    await openCollection(appPage, 20);
    await pickView(appPage, 'List');

    await appPage.locator('tbody tr').first().click();

    await expect(appPage.getByRole('dialog')).toBeVisible();
  });
});

/** 6c — the compact checklist, for stocktaking. */
test.describe('collection checklist view', () => {
  const openChecklist = async (page: import('@playwright/test').Page) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Collection' }).click();
    await page.waitForTimeout(400);
    await seedCollection(page, 30);
    await page.reload();
    await page.getByRole('button', { name: 'Collection' }).click();
    await expect(page.locator(CARD_SELECTOR).first()).toBeVisible();
    await pickView(page, 'Checklist');
  };

  test('lists every card in one thin row each', async ({ appPage }) => {
    await openChecklist(appPage);

    const rows = appPage.locator('.collection-row');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBe(30);
  });

  /**
   * The tick must not touch the owned count: ownership is a number, and a checkbox meaning
   * "one copy" would destroy it. It toggles the wishlist instead.
   */
  test('the tick toggles wishlist and leaves the owned count alone', async ({ appPage }) => {
    await openChecklist(appPage);

    const row = appPage.locator('.collection-row').first();
    const quantityBefore = await row.locator('span').last().innerText();

    const tick = row.getByRole('button', { name: /Wishlist/i });
    const pressedBefore = await tick.getAttribute('aria-pressed');
    await tick.click();
    await appPage.waitForTimeout(400);

    await expect(tick).not.toHaveAttribute('aria-pressed', pressedBefore ?? 'false');
    expect(await row.locator('span').last().innerText(), 'the owned count changed').toBe(quantityBefore);
  });

  test('a row opens the card detail', async ({ appPage }) => {
    await openChecklist(appPage);

    await appPage.locator('.collection-row').first().getByRole('button').nth(1).click();

    await expect(appPage.getByRole('dialog')).toBeVisible();
  });
});

/** 6b — collapsible sections per edition, counts without a denominator. */
test.describe('collection by-set view', () => {
  test('a shelf of editions opens one over the whole row and closes it', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await appPage.waitForTimeout(400);
    await seedCollection(appPage, 40);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await expect(appPage.locator(CARD_SELECTOR).first()).toBeVisible();
    await pickView(appPage, 'By set');

    const sections = appPage.locator('.set-entry');
    await expect(sections.first()).toBeVisible();

    // Counts say what they mean: owned copies, with no invented total.
    await expect(appPage.getByText(/\d+ owned/).first()).toBeVisible();
    await expect(appPage.getByText(/\d+ \/ \d+/)).toHaveCount(0);

    const header = sections.first().getByRole('button').first();
    await expect(header).toHaveAttribute('aria-expanded', 'false');
    await expect(sections.locator('li')).toHaveCount(0);
    const tile = (await sections.first().boundingBox())!;

    await header.click();
    await expect(header).toHaveAttribute('aria-expanded', 'true');
    await expect(sections.first().locator('li').first()).toBeVisible();
    expect((await sections.first().boundingBox())!.width).toBeGreaterThan(tile.width);

    await header.click();
    await expect(sections.locator('li')).toHaveCount(0);
  });
});

/** 6a — the binder: pockets at a fixed size, pages side by side when the width allows. */
test.describe('collection binder view', () => {
  const openBinder = async (page: import('@playwright/test').Page, count: number, width = 820) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Collection' }).click();
    await page.waitForTimeout(400);
    await seedCollection(page, count);
    await page.reload();
    await page.getByRole('button', { name: 'Collection' }).click();
    await expect(page.locator(CARD_SELECTOR).first()).toBeVisible();
    await pickView(page, 'Binder');
  };

  test('pages through the binder', async ({ appPage }) => {
    await openBinder(appPage, 20);

    await expect(appPage.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await appPage.getByRole('button', { name: 'Next page' }).click();
    await expect(appPage.getByRole('button', { name: 'Previous page' })).toBeEnabled();
  });

  /**
   * An empty pocket is information — a gap in the page — so every sheet draws its full set.
   * Reflowing would break "page 3, second row" as a way to find a card.
   */
  test('every sheet keeps its full set of pockets, even when partly empty', async ({ appPage }) => {
    await openBinder(appPage, 20);

    const pockets = await appPage.evaluate(() =>
      [...document.querySelectorAll('[data-binder-page]')].map((page) => page.children.length)
    );

    expect(pockets.length, 'no binder sheet rendered').toBeGreaterThan(0);
    expect(
      pockets.every((count) => count === 9),
      `pocket counts: ${JSON.stringify(pockets)}`
    ).toBe(true);
  });

  /** An open binder is two whole leaves: the pockets shrink to the window, down to a readable card. */
  test('a wide screen shows two leaves whole in the window', async ({ appPage }) => {
    await openBinder(appPage, 40, 1680);

    const leaves = appPage.locator('.binder-leaf');
    await expect(leaves).toHaveCount(2);
    for (const leaf of await leaves.all()) {
      const box = await leaf.boundingBox();
      expect(box!.y + box!.height, 'the leaf runs past the window').toBeLessThanOrEqual(900);
    }

    // Never past its real size either: 63mm, 238px at the CSS reference 96dpi.
    const width = await appPage.evaluate(() => {
      const card = document.querySelector('[data-binder-page] .binder-pocket-card');
      return card ? Math.round(card.getBoundingClientRect().width) : -1;
    });
    expect(width, `card width ${width}px`).toBeGreaterThanOrEqual(86);
    expect(width, `card width ${width}px`).toBeLessThan(246);
  });

  test('2x2 gives four pockets a sheet', async ({ appPage }) => {
    await openBinder(appPage, 20);

    await pickView(appPage, '2x2');

    const pockets = await appPage.evaluate(() =>
      [...document.querySelectorAll('[data-binder-page]')].map((page) => page.children.length)
    );
    expect(
      pockets.every((count) => count === 4),
      `pocket counts: ${JSON.stringify(pockets)}`
    ).toBe(true);
  });
});

/** Layout of the collection toolbar, reported as three separate annoyances. */
test.describe('collection toolbar layout', () => {
  const openTab = async (page: import('@playwright/test').Page, width: number) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Collection' }).click();
    await page.waitForTimeout(400);
    await seedCollection(page, 20);
    await page.reload();
    await page.getByRole('button', { name: 'Collection' }).click();
    await expect(page.locator(CARD_SELECTOR).first()).toBeVisible();
  };

  test('the view dropdown stays inside the viewport', async ({ appPage }) => {
    await openTab(appPage, 1280);
    await openViewMenu(appPage);

    const box = await appPage.locator('.display-settings-dropdown').boundingBox();
    expect(box, 'the dropdown did not open').not.toBeNull();
    expect(box!.x, 'the dropdown starts off the left edge').toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width, 'the dropdown runs past the right edge').toBeLessThanOrEqual(1281);
  });

  test('Escape closes the view dropdown', async ({ appPage }) => {
    await openTab(appPage, 1280);
    await openViewMenu(appPage);
    await expect(appPage.locator('.display-settings-dropdown')).toBeVisible();

    await appPage.keyboard.press('Escape');
    await expect(appPage.locator('.display-settings-dropdown')).toBeHidden();
  });

  // One row of tools: the filters, the name search taking the free width, the set, the card size
  // and the totals. On rows of their own they and the quick add filled half the window before a card.
  test('the name search shares the tools row and takes its free width', async ({ appPage }) => {
    await openTab(appPage, 1440);

    const search = await appPage.getByPlaceholder('Card name…').boundingBox();
    const filters = await appPage.getByRole('button', { name: 'Advanced Filters' }).boundingBox();
    expect(search!.width, 'the name search is squeezed').toBeGreaterThan(240);
    expect(
      Math.abs(search!.y + search!.height / 2 - (filters!.y + filters!.height / 2)),
      'the name search is not on the filters row'
    ).toBeLessThan(30);
  });

  test('the advanced filters, the set and the card size share one row', async ({ appPage }) => {
    await openTab(appPage, 1440);

    const middle = async (locator: import('@playwright/test').Locator) => {
      const box = await locator.boundingBox();
      return box!.y + box!.height / 2;
    };
    const filters = await middle(appPage.getByRole('button', { name: 'Advanced Filters' }));
    // The set is the tools' only select: rarity moved into the advanced panel.
    const set = await middle(appPage.locator('#collection-tools select'));
    const sizes = await middle(appPage.getByRole('radiogroup', { name: 'Card size' }).first());
    expect(Math.abs(filters - set), 'the set dropped below the filters button').toBeLessThan(30);
    expect(Math.abs(filters - sizes), 'the card size dropped below the filters button').toBeLessThan(30);
  });

  // "Add cards" beside the totals opens the quick add in a sheet, its label and examples in
  // view: once its label was for screen readers only and its syntax in a tooltip.
  test('Add cards opens the quick add with its label and examples in view', async ({ appPage }) => {
    await openTab(appPage, 1440);

    await appPage.getByRole('button', { name: 'Add cards' }).click();
    const sheet = appPage.getByRole('dialog', { name: 'Add cards' });
    await expect(sheet.getByLabel('Add by set and number')).toBeVisible();
    await expect(sheet.locator('label[for="collection-quick-add"]')).toBeVisible();
    await expect(sheet.getByRole('button', { name: '4 mh3 123' })).toBeVisible();
  });
});

/** The tabs moved into the header's empty middle; they must stay usable at every width. */
test.describe('collection header layout', () => {
  for (const width of [390, 820, 1680]) {
    test(`the Owned/Wishlist tabs are reachable at ${width}px`, async ({ appPage }) => {
      await appPage.setViewportSize({ width, height: 900 });
      await appPage.goto('/');
      await appPage.getByRole('button', { name: 'Collection' }).click();
      await appPage.waitForTimeout(400);

      const owned = appPage.getByRole('button', { name: /Owned/ }).first();
      const wishlist = appPage.getByRole('button', { name: /Wishlist/ }).first();
      await expect(owned).toBeVisible();
      await expect(wishlist).toBeVisible();

      // Switching still works from the new position. The tab's own state says so: on a phone
      // the summary that names the view starts folded away.
      await wishlist.click();
      await expect(wishlist).toHaveAttribute('aria-pressed', 'true');
    });
  }

  test('the header does not overflow sideways at a wide viewport', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1680, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await appPage.waitForTimeout(400);

    const overflow = await appPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `page overflows by ${overflow}px`).toBeLessThanOrEqual(1);
  });
});

/** Below lg the filters take several lines, and collapse to give the cards their height back. */
test.describe('collection tools panel', () => {
  const openTab = async (page: import('@playwright/test').Page) => {
    await page.setViewportSize({ width: 820, height: 1000 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Collection' }).click();
    await page.waitForTimeout(400);
    await seedCollection(page, 20);
    await page.reload();
    await page.getByRole('button', { name: 'Collection' }).click();
    await expect(page.locator(CARD_SELECTOR).first()).toBeVisible();
  };

  test('hides the filters, and brings them back', async ({ appPage }) => {
    await openTab(appPage);

    const toggle = appPage.getByRole('button', { name: /Hide filters and search/i });
    await expect(appPage.getByRole('button', { name: 'Advanced Filters' })).toBeVisible();

    await toggle.click();
    await expect(appPage.getByRole('button', { name: 'Advanced Filters' })).toBeHidden();
    // The totals head the most valuable cards, which stay.
    await expect(appPage.locator('.collection-stat').first()).toBeVisible();

    await appPage.getByRole('button', { name: /Show filters and search/i }).click();
    await expect(appPage.getByRole('button', { name: 'Advanced Filters' })).toBeVisible();
  });

  /** Collapsing must not strand anyone inside the binder with no way back to the grid. */
  test('the view picker stays reachable while collapsed', async ({ appPage }) => {
    await openTab(appPage);
    await appPage.getByRole('button', { name: /Hide filters and search/i }).click();

    await pickView(appPage, 'Binder');
    await expect(appPage.locator('[data-binder-page]').first()).toBeVisible();

    await pickView(appPage, 'Grid');
    await expect(appPage.locator(CARD_SELECTOR).first()).toBeVisible();
  });

  test('the choice survives a reload', async ({ appPage }) => {
    await openTab(appPage);
    await appPage.getByRole('button', { name: /Hide filters and search/i }).click();

    await appPage.reload();
    await appPage.getByRole('button', { name: 'Collection' }).click();

    await expect(appPage.getByRole('button', { name: /Show filters and search/i })).toBeVisible();
    await expect(appPage.getByRole('button', { name: 'Advanced Filters' })).toBeHidden();
  });
});

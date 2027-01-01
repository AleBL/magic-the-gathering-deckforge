import { expect, stubCard, test } from './fixtures';
import { seedDecks } from './seed';

/**
 * Horizontal overflow is the one responsive failure with no judgement call in it, so the
 * breakpoint sweep is an assertion rather than a screenshot review.
 */

const VIEWPORTS = [
  { name: '320  (smallest phone)', width: 320, height: 640 },
  { name: '375  (iPhone SE/13 mini)', width: 375, height: 667 },
  { name: '390  (iPhone 13/14)', width: 390, height: 844 },
  { name: '414  (large phone)', width: 414, height: 896 },
  { name: '768  (tablet portrait)', width: 768, height: 1024 },
  { name: '1024 (tablet landscape)', width: 1024, height: 768 },
  { name: '1280 (laptop)', width: 1280, height: 800 },
  { name: '1440 (desktop)', width: 1440, height: 900 },
  { name: '2560 (ultrawide)', width: 2560, height: 1080 }
];

const TABS = ['Search Cards', 'My Decks', 'My Collection'] as const;

/** Horizontal overflow in CSS pixels; 1px of tolerance absorbs sub-pixel rounding. */
async function horizontalOverflow(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return Math.max(0, doc.scrollWidth - window.innerWidth);
  });
}

for (const viewport of VIEWPORTS) {
  test(`no horizontal overflow at ${viewport.name}`, async ({ appPage }) => {
    await appPage.setViewportSize({ width: viewport.width, height: viewport.height });
    await appPage.goto('/');

    for (const tab of TABS) {
      await appPage.getByRole('button', { name: tab }).click();
      // The deck and collection tabs are lazy chunks; wait for their heading to land
      // before measuring, or the measurement races the Suspense fallback.
      await expect(appPage.getByRole('main')).toBeVisible();
      await appPage.waitForTimeout(300);

      const overflow = await horizontalOverflow(appPage);
      expect(overflow, `"${tab}" overflows by ${overflow}px at ${viewport.width}px wide`).toBeLessThanOrEqual(1);
    }
  });
}

// Overlays are where 320px usually breaks: a dialog with a fixed min-width.
test('an open modal does not overflow the narrowest phone', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 320, height: 640 });
  await appPage.goto('/');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
  await appPage.getByRole('button', { name: /^Add .+ to / }).click();

  await appPage.getByRole('button', { name: 'My Decks' }).click();

  // Below `sm` the on-screen toolbars are replaced entirely by the navbar's page menu, so
  // this is the only route to the version history on a phone.
  await appPage.getByRole('button', { name: 'Actions', exact: true }).click();
  await appPage
    .getByRole('button', { name: /version history/i })
    .first()
    .click();

  const dialog = appPage.getByRole('dialog');
  await expect(dialog).toBeVisible();

  const overflow = await horizontalOverflow(appPage);
  expect(overflow, `the page overflows by ${overflow}px with the history open`).toBeLessThanOrEqual(1);

  // Not just "the page does not scroll" — the dialog itself has to fit and start on-screen.
  const box = await dialog.boundingBox();
  expect(box!.width, `the save dialog is ${box!.width}px wide in a 320px viewport`).toBeLessThanOrEqual(320);
  expect(box!.x, 'the save dialog starts off-screen').toBeGreaterThanOrEqual(0);
});

// WCAG 2.2 SC 2.5.8 (Target Size, Minimum) asks for 24×24 CSS px. Buttons that are
// comfortable with a mouse are routinely too small to hit with a thumb.
test('touch targets meet the 24px minimum on a phone viewport', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.goto('/');

  const undersized = await appPage.evaluate(() => {
    const MIN = 24;
    const offenders: { label: string; w: number; h: number }[] = [];
    for (const el of Array.from(document.querySelectorAll('button, a[href], [role="button"]'))) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue; // not rendered
      if (rect.width >= MIN && rect.height >= MIN) continue;
      const label =
        el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 40) || el.className.toString().slice(0, 40);
      offenders.push({ label, w: Math.round(rect.width), h: Math.round(rect.height) });
    }
    return offenders;
  });

  expect(undersized, `undersized targets: ${JSON.stringify(undersized)}`).toEqual([]);
});

test('search results reflow without overflow on the narrowest phone', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 320, height: 640 });
  await appPage.goto('/');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
  await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeVisible();

  const overflow = await horizontalOverflow(appPage);
  expect(overflow, `search results overflow by ${overflow}px at 320px`).toBeLessThanOrEqual(1);
});

/**
 * At an in-between width one deck cover once took 48-69% of the screen, and below lg the artwork
 * was dropped. It is back at every width as the right of a compact row, so the list shows each
 * deck's art without turning into a long scroll.
 */
test.describe('saved deck rows at in-between widths', () => {
  const WIDTHS = [650, 768, 834, 900];

  for (const width of WIDTHS) {
    test(`each saved deck stays compact at ${width}px`, async ({ appPage }) => {
      await appPage.setViewportSize({ width, height: 900 });
      await appPage.goto('/');
      // Dexie must create the stores before the seed can write to them.
      await appPage.getByRole('button', { name: 'My Decks' }).click();
      await seedDecks(appPage, ['Aggro', 'Control', 'Combo', 'Ramp']);
      await appPage.reload();
      await appPage.getByRole('button', { name: 'My Decks' }).click();

      // Below lg the contents are the page while no deck is open: no toggle stands before them.
      await expect(appPage.getByRole('heading', { name: /Saved decks \(4\)/ })).toBeVisible();

      await expect(appPage.locator('.deck-box-art').first()).toBeVisible();

      const box = appPage.locator('.deck-box').first();
      const share = await box.evaluate((el) => el.getBoundingClientRect().height / window.innerHeight);
      expect(share, `a saved deck row takes ${Math.round(share * 100)}% of the viewport height`).toBeLessThan(0.25);
    });
  }

  test('the cover stays bounded once the list is a sidebar', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await seedDecks(appPage, ['Aggro', 'Control', 'Combo', 'Ramp']);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Decks' }).click();

    const cover = appPage.locator('.deck-box-art').first();
    await expect(cover).toBeVisible();
    const share = await cover.evaluate((el) => el.getBoundingClientRect().height / window.innerHeight);
    expect(share, `the deck cover takes ${Math.round(share * 100)}% of the viewport height`).toBeLessThan(0.35);
  });
});

test.describe('decks on a phone', () => {
  // Below lg the contents and an open deck are each a page: the deck replaces the list, and
  // "‹ My Decks" at its top brings the list back.
  test('an open deck replaces the contents and its back link returns to them', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 390, height: 844 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await seedDecks(appPage, ['Aggro', 'Control']);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Decks' }).click();

    const contents = appPage.getByRole('heading', { name: /Saved decks \(2\)/ });
    await expect(contents).toBeVisible();

    await appPage.locator('.deck-box').filter({ hasText: 'Control' }).first().click();
    await expect(contents).toBeHidden();
    const back = appPage.locator('.deck-back-link');
    await expect(back).toBeVisible();

    await back.click();
    await expect(contents).toBeVisible();
    await expect(back).toBeHidden();
  });
});

test.describe('the settings menu on a short window', () => {
  // It hung past the bottom edge with no way to scroll to its last entries.
  test('scrolls to its last entry and closes with Escape', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1280, height: 560 });
    await appPage.goto('/');
    const trigger = appPage.locator('.profile-menu-trigger');
    await trigger.click();

    const menu = appPage.locator('.profile-menu-panel');
    await expect(menu).toBeVisible();
    await expect
      .poll(async () => {
        const box = (await menu.boundingBox())!;
        return box.y + box.height;
      })
      .toBeLessThanOrEqual(560);

    const last = menu.getByRole('link').or(menu.getByRole('button')).or(menu.getByRole('menuitem')).last();
    await last.scrollIntoViewIfNeeded();
    const box = (await last.boundingBox())!;
    expect(box.y + box.height, 'the last entry is out of reach').toBeLessThanOrEqual(560);

    await appPage.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

test.describe('an open deck on a phone', () => {
  // The rows' text carried its own z-index out of the row and painted over the pinned buttons.
  test('its rows pass under the Playtest and Edit bar', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 390, height: 844 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    const cards = Array.from({ length: 24 }, (_, index) => ({
      id: `row-${index}`,
      name: `Row Card ${index}`,
      type_line: 'Instant',
      cmc: 1,
      rarity: 'common'
    }));
    await seedDecks(appPage, ['Long Deck'], cards);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await appPage.locator('.deck-box').first().click();

    const bar = appPage.locator('.deck-phone-actions');
    await expect(bar).toBeVisible();
    const row = appPage.locator('[data-deck-card-id="row-3"]');
    await expect(row).toBeAttached();
    // Nothing on the page is hit while the cover grows into the header.
    await expect(appPage.locator('html')).not.toHaveAttribute('data-travel');

    const onTop = await row.evaluate((el) => {
      const strip = document.querySelector('.deck-phone-actions')!;
      const middle = (box: DOMRect) => box.top + box.height / 2;
      let scroller = el.parentElement!;
      while (scroller.scrollHeight <= scroller.clientHeight || getComputedStyle(scroller).overflowY === 'visible')
        scroller = scroller.parentElement!;
      scroller.scrollTop += middle(el.getBoundingClientRect()) - middle(strip.getBoundingClientRect());
      const box = strip.getBoundingClientRect();
      const under = el.getBoundingClientRect();
      if (Math.abs(middle(box) - middle(under)) > 4) return 'the row never reached the bar';
      return [0.1, 0.3, 0.5, 0.7, 0.9]
        .map((x) => document.elementFromPoint(box.left + box.width * x, middle(box)))
        .every((hit) => strip.contains(hit));
    });
    expect(onTop, 'a deck row paints over the bar').toBe(true);
  });

  // The button at the top and the bar's "More" opened the same list.
  test('it has one menu, without what the bar already holds', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 320, height: 640 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await seedDecks(appPage, ['Only Deck']);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    // New and Import stand on the page, so the bar repeats neither.
    const top = appPage.getByRole('button', { name: 'Actions', exact: true });
    await expect(top).toBeHidden();
    await expect(appPage.getByRole('button', { name: 'Import / Export' })).toBeVisible();

    await appPage.locator('.deck-box').first().click();
    await expect(top).toBeHidden();
    await appPage.locator('.deck-phone-actions').getByRole('button', { name: 'More' }).click();

    const menu = appPage.getByRole('dialog');
    await expect(menu.getByRole('button', { name: 'Version history' })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Life counter' })).toBeVisible();
    await expect(menu.getByRole('button', { name: /^(Edit|Playtest|Saved decks)$/ })).toHaveCount(0);
    const cut = await menu
      .locator('.page-menu-item')
      .evaluateAll((items) => items.filter((item) => item.scrollWidth > item.clientWidth).map((i) => i.textContent));
    expect(cut, 'a label runs out of its tile').toEqual([]);

    await appPage.keyboard.press('Escape');
    await appPage.locator('.deck-back-link').click();
    await expect(appPage.getByRole('button', { name: 'Import / Export' })).toBeVisible();
  });
});

// Its label ran past the heading in Spanish: "Nuev".
test('the new deck button is whole on the narrowest phone', async ({ appPage }) => {
  await appPage.addInitScript(() => window.localStorage.setItem('deckforge_language', 'es'));
  await appPage.setViewportSize({ width: 320, height: 640 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'Mis mazos' }).click();
  await seedDecks(appPage, ['Uno', 'Dos']);
  await appPage.reload();
  await appPage.getByRole('button', { name: 'Mis mazos' }).click();

  const button = appPage.getByRole('button', { name: 'Nuevo mazo', exact: true });
  await expect(button).toBeVisible();
  const [box, cut] = await button.evaluate((el) => [el.getBoundingClientRect().right, el.scrollWidth - el.clientWidth]);
  expect(cut, 'the label is cut').toBeLessThanOrEqual(0);
  expect(box).toBeLessThanOrEqual(320 - 16);
  const heading = appPage.getByRole('heading', { name: /Mazos guardados/ });
  const under = await heading.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(under, 'the heading runs under the buttons').toBeLessThanOrEqual(0);
});

// "Comman… invál…" beside an open list, and "Commander" past the edge of its cover on a phone.
test('a format tag is whole in the deck list and on the covers', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(appPage, ['One', 'Two']);
  await appPage.evaluate(async () => {
    const database: IDBDatabase = await new Promise((resolve) => {
      const request = indexedDB.open('MagicDecksDB');
      request.onsuccess = () => resolve(request.result);
    });
    const transaction = database.transaction('decks', 'readwrite');
    const store = transaction.objectStore('decks');
    const all = store.getAll();
    all.onsuccess = () => all.result.forEach((deck) => store.put({ ...deck, format: 'commander' }));
    await new Promise((resolve) => (transaction.oncomplete = resolve));
  });

  const lost = () =>
    appPage
      .locator('.deck-box .format-chip:visible')
      .evaluateAll((chips) =>
        chips.flatMap((chip) =>
          [chip, ...chip.children].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent)
        )
      );
  for (const width of [320, 390, 1024]) {
    await appPage.setViewportSize({ width, height: 760 });
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await expect(appPage.locator('.deck-box .format-chip:visible').first()).toContainText('Commander');
    expect(await lost(), `in the list at ${width}px`).toEqual([]);

    await appPage
      .getByRole('button', { name: /all decks/i })
      .first()
      .click();
    await expect(appPage.locator('.deck-box-cover').first()).toBeVisible();
    expect(await lost(), `on the covers at ${width}px`).toEqual([]);
  }
});

// The list scrolls, so a ring drawn outside a full-width action lost its two sides.
test('the phone page menu shows the whole focus ring beside a large icon', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(appPage, ['Burn'], [stubCard()]);
  await appPage.reload();
  await appPage.getByRole('button', { name: /Burn/ }).first().click();
  await appPage.locator('.deck-phone-actions').getByRole('button', { name: 'More' }).click();
  const action = appPage.getByRole('dialog').getByRole('group').getByRole('button', { disabled: false }).first();
  await expect(action).toBeVisible();
  await appPage.keyboard.press('Tab'); // a key press, so the focus shows its ring
  await action.focus();
  const { ring, icon } = await action.evaluate((button) => {
    const style = getComputedStyle(button);
    return {
      ring: parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset),
      icon: parseFloat(getComputedStyle(button.querySelector('svg')!).width)
    };
  });
  expect(ring, 'the ring reaches past the button, where the list clips it').toBeLessThanOrEqual(0);
  expect(icon).toBe(24);
});

// The view button covered the end of the saved note in the editor's header.
test('the saved note is not covered in the phone editor', async ({ appPage }) => {
  await appPage.addInitScript(() => window.localStorage.setItem('deckforge_language', 'pt'));
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.goto('/');
  await appPage
    .getByRole('button', { name: /^Adicionar .+ a/ })
    .first()
    .click();
  await appPage.getByRole('button', { name: 'Meus Decks' }).click();
  await appPage.getByRole('button', { name: 'Deck', exact: true }).click();

  const header = appPage.locator('.panel-header-editing');
  const note = header.getByRole('status').filter({ hasText: 'Salvo' });
  await expect(note).toBeVisible();
  const covered = await note.evaluate((mark) => {
    const box = mark.getBoundingClientRect();
    return !mark.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  });
  expect(covered).toBe(false);
});

// The formats and their rules are taller than a phone: the window ran past both ends of it.
test('the new deck window fits a small phone, its buttons in reach', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1280, height: 560 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await appPage.getByRole('button', { name: 'New deck' }).first().click();
  const dialog = appPage.getByRole('dialog', { name: 'New deck' });
  await appPage.setViewportSize({ width: 390, height: 667 });

  const box = (await dialog.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(667);
  await expect(dialog.getByRole('button', { name: 'Create deck' })).toBeInViewport();
  await dialog.getByRole('radio', { name: /Pauper/ }).check();
});

// 720px is also what a common monitor shows at 200% zoom.
test('the page tabs stay on one line, inside the window, at 720px', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 720, height: 450 });
  await appPage.goto('/');
  for (const name of ['Search cards', 'My decks', 'My collection']) {
    const box = (await appPage.getByRole('button', { name, exact: true }).first().boundingBox())!;
    expect(box.y, name).toBeGreaterThanOrEqual(0);
    expect(box.height, name).toBeLessThan(56);
  }
});

// The search and the analysis had a row of their own under the pages' row.
test('the phone editor has its three pages on one row', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.goto('/');
  await appPage
    .getByRole('button', { name: /^Add .+ to / })
    .first()
    .click();
  await appPage.getByRole('button', { name: 'My Decks' }).click();

  const pages = appPage.locator('.deck-edit-mobile-tabs [aria-pressed]');
  await expect(pages).toHaveCount(3);
  const tops = await pages.evaluateAll((all) => all.map((page) => Math.round(page.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);

  await pages.nth(2).click();
  await expect(pages.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await expect(appPage.getByRole('combobox', { name: 'Parts of the analysis' })).toBeVisible();
  await pages.nth(0).click();
  await expect(appPage.getByRole('combobox', { name: 'Search cards...' })).toBeVisible();
});

// With no deck open, "Playtest", "Print" and "Export" did nothing.
test('the phone page menu offers a deck its actions only when there is one', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await expect(appPage.getByRole('button', { name: 'Actions', exact: true })).toHaveCount(0);
  const menu = appPage.getByRole('dialog');
  await seedDecks(appPage, ['Burn'], [stubCard()]);
  await appPage.reload();
  await appPage.getByRole('button', { name: /Burn/ }).first().click();
  await appPage.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await appPage.getByRole('button', { name: 'Actions', exact: true }).click();
  await expect(menu.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
});

// Pinned, the header stood 105px tall over tabs that wait at 56px, and it hid the first cards.
test('the pinned phone editor header leaves the zone tabs in view, and names keep their words', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(
    appPage,
    ['Long names'],
    Array.from({ length: 14 }, (_, index) => ({
      ...stubCard({ id: `long-${index}`, name: `Fable of the Mirror-Breaker, Part ${index + 1}` }),
      mana_cost: '{2}{R}'
    }))
  );
  await appPage.reload();
  await appPage
    .getByRole('button', { name: /Long names/ })
    .first()
    .click();
  await appPage.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await appPage.getByRole('button', { name: 'Deck', exact: true }).click();

  const names = appPage.locator('.deck-row[data-editing] .deck-card-name');
  await expect(names.first()).toBeVisible();
  // The letters reach a little past their tight lines: only a whole line more is a name cut.
  const cut = await names.evaluateAll(
    (all) =>
      all.filter((name) => name.scrollWidth > name.clientWidth + 1 || name.scrollHeight > name.clientHeight + 10).length
  );
  expect(cut, 'names cut in the editor').toBe(0);

  await names.last().scrollIntoViewIfNeeded();
  const header = appPage.locator('.panel-header-editing[data-stuck]');
  await expect(header).toBeVisible();
  const headerBox = (await header.boundingBox())!;
  const tabs = (await appPage.getByRole('tab', { name: /^Main deck/ }).boundingBox())!;
  expect(headerBox.y + headerBox.height).toBeLessThanOrEqual(tabs.y + 1);
});

// Long words and the reader's larger text ran over the count beside them, or out of the page.
for (const { width, text } of [
  { width: 320, text: 'md' },
  { width: 390, text: '2xl' }
]) {
  test(`the phone's piles and figures hold their words at ${width}px, text ${text}`, async ({ appPage }) => {
    await appPage.addInitScript((size) => {
      window.localStorage.setItem('deckforge_language', 'pt');
      window.localStorage.setItem('deckforge_text_size', size);
    }, text);
    await appPage.setViewportSize({ width, height: 844 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Meus Decks' }).click();
    await seedDecks(
      appPage,
      ['Burn'],
      Array.from({ length: 60 }, (_, index) => stubCard({ id: `bolt-${index}` }))
    );
    await appPage.reload();
    await appPage.getByRole('button', { name: /Burn/ }).first().click();
    await appPage.getByRole('button', { name: 'Playtest' }).first().click();
    const table = appPage.getByRole('dialog', { name: /playtest/i });
    await table.getByRole('button', { name: 'Ficar com a mão' }).click();
    // An instant resolves into the graveyard, so that pile shows a count too.
    await table.locator('.playtest-hand-card-size').first().click();
    await expect(table.locator('.playtest-pile-count')).toHaveCount(2);

    const crowded = await table.locator('.playtest-pile').evaluateAll((piles) =>
      piles.flatMap((pile) => {
        const words = [...pile.querySelectorAll('span')].at(-1)!;
        const range = document.createRange();
        range.selectNodeContents(words);
        const end = range.getBoundingClientRect().right;
        const next = pile.querySelector('.playtest-pile-count') ?? pile;
        const limit = next === pile ? pile.getBoundingClientRect().right : next.getBoundingClientRect().left;
        return end > limit ? [`${words.textContent}: ${Math.round(end - limit)}px`] : [];
      })
    );
    expect(crowded, 'words over the count, or past their button').toEqual([]);
  });
}

test('the editor figures stay in the page at the largest text', async ({ appPage }) => {
  await appPage.addInitScript(() => {
    window.localStorage.setItem('deckforge_language', 'pt');
    window.localStorage.setItem('deckforge_text_size', '2xl');
  });
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'Meus Decks' }).click();
  await seedDecks(appPage, ['Burn'], [stubCard()]);
  await appPage.reload();
  await appPage.getByRole('button', { name: /Burn/ }).first().click();
  await appPage.getByRole('button', { name: 'Editar', exact: true }).first().click();
  await appPage.getByRole('button', { name: 'Deck', exact: true }).click();
  const strip = appPage.locator('.deck-curve-strip');
  await expect(strip).toBeVisible();
  const past = await strip.evaluate((page) => {
    const edge = page.getBoundingClientRect().right;
    return Math.max(...[...page.querySelectorAll('dd')].map((figure) => figure.getBoundingClientRect().right - edge));
  });
  expect(past).toBeLessThanOrEqual(0);
});

test('the editor format stays in the page on a narrow phone at the largest text', async ({ appPage }) => {
  await appPage.addInitScript(() => {
    window.localStorage.setItem('deckforge_language', 'pt');
    window.localStorage.setItem('deckforge_text_size', '2xl');
  });
  await appPage.setViewportSize({ width: 320, height: 844 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'Meus Decks' }).click();
  await seedDecks(appPage, ['Burn'], [stubCard()]);
  await appPage.reload();
  await appPage.getByRole('button', { name: /Burn/ }).first().click();
  await appPage.getByRole('button', { name: 'Editar', exact: true }).first().click();
  await appPage.getByRole('button', { name: 'Deck', exact: true }).click();
  const { past, width } = await appPage.locator('.deck-edit-meta select').evaluate((select) => {
    const edge = select.closest('.panel-header-editing')!.getBoundingClientRect().right;
    const box = select.getBoundingClientRect();
    return { past: box.right - edge, width: box.width };
  });
  expect(past).toBeLessThanOrEqual(0);
  expect(width, 'room for the format, not only its arrow').toBeGreaterThan(130);
});

// The table of figures kept each label on one line and pushed the window 21px past its edge.
test('the deck comparison stays in its window on a narrow phone at the largest text', async ({ appPage }) => {
  await appPage.addInitScript(() => {
    window.localStorage.setItem('deckforge_language', 'pt');
    window.localStorage.setItem('deckforge_text_size', '2xl');
  });
  await appPage.setViewportSize({ width: 320, height: 844 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'Meus Decks' }).click();
  await seedDecks(
    appPage,
    ['Burn', 'Elfos'],
    Array.from({ length: 60 }, (_, index) => ({ ...stubCard({ id: `lotus-${index}` }), prices: { usd: '1234.50' } }))
  );
  await appPage.reload();
  await appPage.getByRole('button', { name: /^Mais ações Burn$/ }).click();
  await appPage.getByRole('menuitem', { name: 'Comparar com…' }).click();
  const dialog = appPage.getByRole('dialog', { name: 'Comparar decks' });
  await expect(dialog.locator('.compare-facts')).toBeVisible();
  await dialog.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)));
  const past = await dialog.evaluate((window) => {
    const edge = window.getBoundingClientRect().right;
    return Math.max(...[...window.querySelectorAll('td, th')].map((cell) => cell.getBoundingClientRect().right - edge));
  });
  expect(past).toBeLessThanOrEqual(0);
});

/** Portuguese has the longest labels, and the letters are set as the settings menu does. */
async function openPortugueseDeck(page: import('@playwright/test').Page) {
  await page.addInitScript(() => window.localStorage.setItem('deckforge_language', 'pt'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Meus Decks' }).click();
  await seedDecks(page, ['07 · Pauper (only commons)'], [stubCard()], { format: 'modern' });
  await page.reload();
  await page
    .getByRole('button', { name: /Pauper/ })
    .first()
    .click();
}

const setText = (page: import('@playwright/test').Page, size: string) =>
  page.evaluate((text) => (document.documentElement.dataset.text = text), size);

// The header was as tall as its letters asked for, whatever stood in it: with the smaller ones the
// buttons were over the tabs.
test("the open deck's buttons stay above its tabs at every text size", async ({ appPage }) => {
  await openPortugueseDeck(appPage);
  for (const width of [640, 853, 1024, 1280, 1536]) {
    await appPage.setViewportSize({ width, height: 900 });
    for (const text of ['sm', 'md', '2xl']) {
      await setText(appPage, text);
      const room = () =>
        appPage.evaluate(() => {
          const buttons = [...document.querySelectorAll('.panel-header-controls button')];
          const tabs = document.querySelector('.deck-preview-section [role="tablist"]')!;
          return tabs.getBoundingClientRect().top - Math.max(...buttons.map((el) => el.getBoundingClientRect().bottom));
        });
      await expect.poll(room, `${width}px, ${text}`).toBeGreaterThanOrEqual(0);
    }
  }
});

test('the editor menu is whole beside a narrow search', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1024, height: 768 });
  await openPortugueseDeck(appPage);
  await appPage.getByRole('button', { name: 'Editar', exact: true }).first().click();
  const pane = appPage.locator('.deck-edit-pane-deck');
  await pane.getByRole('button', { name: 'Mais ações', exact: true }).click();
  const menu = (await appPage.getByRole('menu').boundingBox())!;
  const page = (await pane.boundingBox())!;
  expect(menu.x).toBeGreaterThanOrEqual(page.x);
  expect(menu.x + menu.width).toBeLessThanOrEqual(page.x + page.width);
});

// The offline seal joins the row: the tabs were in its middle whatever stood beside them.
for (const offline of [false, true]) {
  test(`the page tabs stand clear of what is beside them ${offline ? 'offline' : 'online'}`, async ({ appPage }) => {
    await openPortugueseDeck(appPage);
    await appPage.context().setOffline(offline);
    await expect(appPage.locator('.offline-seal')).toHaveCount(offline ? 1 : 0);
    for (const width of [640, 768, 1024, 1100, 1280, 1536]) {
      await appPage.setViewportSize({ width, height: 900 });
      for (const text of ['sm', 'md', 'lg', 'xl', '2xl']) {
        await setText(appPage, text);
        const room = () =>
          appPage.evaluate(() => {
            const edge = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
            return Math.min(
              edge('.tab-group').left - edge('.app-brand').right,
              edge('.header-actions').left - edge('.tab-group').right,
              window.innerWidth - edge('.header-actions').right
            );
          });
        await expect.poll(room, `${width}px, ${text}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
}

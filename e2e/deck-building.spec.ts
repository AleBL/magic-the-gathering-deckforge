import { expect, stubCard, test } from './fixtures';
import { seedDecks } from './seed';
import type { Page } from '@playwright/test';

const search = 'Search cards...';

/** Autosave reports in the editor toolbar; "Saved" means the write landed. */
async function expectSaved(page: Page) {
  await expect(page.getByRole('status').filter({ hasText: /^Saved$/ })).toBeVisible();
}

test.describe('deck building', () => {
  test.beforeEach(async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: search }).fill('bolt');
    await appPage.getByRole('combobox', { name: search }).press('Enter');
    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeVisible();
  });

  // Autosave: there is no Save step. The first card starts a deck, and the deck saves itself.
  test('adding a searched card starts a deck that saves itself', async ({ appPage }) => {
    await appPage.getByRole('button', { name: /^Add .+ to / }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();

    await expectSaved(appPage);
    await expect(
      appPage
        .getByRole('region', { name: 'Current deck' })
        .getByRole('button', { name: 'Lightning Bolt', exact: true })
        .first()
    ).toBeVisible();
    await expect(appPage.getByRole('button', { name: /save deck/i })).toHaveCount(0);
  });

  // The session remembers the open deck: a reload reopens it instead of starting a second one.
  test('the deck being edited survives a reload', async ({ appPage }) => {
    await appPage.getByRole('button', { name: /^Add .+ to / }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await expectSaved(appPage);

    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await expectSaved(appPage);
    await expect(
      appPage
        .getByRole('region', { name: 'Current deck' })
        .getByRole('button', { name: 'Lightning Bolt', exact: true })
        .first()
    ).toBeVisible();
  });

  // One workspace: "New deck" asks for a name and a format and opens the same editor, so the
  // format's rules apply from the first card instead of after a later save.
  test('a new deck gets its name and format first, then opens in the editor', async ({ appPage }) => {
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await appPage.getByRole('button', { name: 'New deck' }).first().click();

    const dialog = appPage.getByRole('dialog', { name: 'New deck' });
    await dialog.getByRole('textbox').first().fill('Burn');
    await dialog.getByRole('button', { name: 'Create deck' }).click();
    await expect(dialog).toBeHidden();

    const deckPane = appPage.getByRole('region', { name: 'Current deck' });
    await expect(deckPane.getByRole('heading', { name: 'Burn' })).toBeVisible();
    await expect(appPage.getByRole('status').filter({ hasText: /^Saved$/ })).toBeVisible();

    // The editor's own search pane adds to it, and each result counts what the deck holds.
    const searchPane = appPage.getByRole('region', { name: 'Search' });
    await searchPane.getByRole('combobox', { name: search }).fill('bolt');
    await searchPane.getByRole('combobox', { name: search }).press('Enter');
    await searchPane.getByRole('button', { name: 'Add Lightning Bolt to Burn' }).click();
    await expect(searchPane.locator('.card-add-stepper')).toContainText('1');
    await expect(deckPane.getByRole('button', { name: 'Lightning Bolt', exact: true }).first()).toBeVisible();
  });

  // In the editor's half-width pane the name sat beside the view, export and playtest buttons
  // and was squeezed to "01 · BU…". It now has only Done beside it, and a second line below xl.
  test('the edited deck shows its whole name in a narrow window', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1100, height: 850 });
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await appPage.getByRole('button', { name: 'New deck' }).first().click();
    const dialog = appPage.getByRole('dialog', { name: 'New deck' });
    await dialog.getByRole('textbox').first().fill('01 · Burn (Modern legal)');
    await dialog.getByRole('button', { name: 'Create deck' }).click();

    const name = appPage
      .getByRole('region', { name: 'Current deck' })
      .getByRole('heading', { name: '01 · Burn (Modern legal)' });
    await expect(name).toBeVisible();
    // The text's own line boxes: a clamped name still lays out its hidden lines, 26px each. The
    // font's height alone passes the box by up to 3px, depending on the browser.
    const hidden = await name.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect().bottom - element.getBoundingClientRect().bottom;
    });
    expect(hidden).toBeLessThan(10);
  });

  // The tabs wrap into two rows at this width, and the open one's shape covered both.
  test('the open zone tab leaves the other tabs in sight in a narrow window', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1100, height: 850 });
    await appPage.getByRole('button', { name: /^Add .+ to / }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();

    const zones = appPage.getByRole('region', { name: 'Current deck' }).getByRole('tablist', { name: 'Deck zones' });
    for (const name of [/^Main deck/, /^Tokens/, /^Notes/]) {
      await zones.getByRole('tab', { name }).click();
      await expect
        .poll(() =>
          zones.evaluate((list) => {
            const mark = list.querySelector('.zone-divider-mark')!.getBoundingClientRect();
            return [...list.querySelectorAll('[role="tab"]')]
              .filter((tab) => {
                const box = tab.getBoundingClientRect();
                const width = Math.min(mark.right, box.right) - Math.max(mark.left, box.left);
                const height = Math.min(mark.bottom, box.bottom) - Math.max(mark.top, box.top);
                return width > 2 && height > 2;
              })
              .map((tab) => tab.getAttribute('aria-selected'));
          })
        )
        .toEqual(['true']);
    }
  });

  test('a deck stays in the library after the editor closes and the app reloads', async ({ appPage }) => {
    await appPage.getByRole('button', { name: /^Add .+ to / }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await expectSaved(appPage);
    await appPage.getByRole('button', { name: 'Done' }).click();

    // Decks live in IndexedDB, not component state: a reload is what proves the write landed.
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await expect(appPage.getByRole('heading', { name: /Saved decks \(1\)/ })).toBeVisible();
    await expect(appPage.getByText('Unnamed deck').first()).toBeVisible();
  });
});

// The left page was blank: nothing said why, or what to do about it.
test('the analysis of an empty deck says what it is waiting for', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await appPage.getByRole('button', { name: 'New deck' }).first().click();
  const dialog = appPage.getByRole('dialog', { name: 'New deck' });
  await dialog.getByRole('button', { name: 'Create deck' }).click();

  await appPage.getByRole('radio', { name: 'Analysis' }).click();
  const analysis = appPage.getByRole('region', { name: 'Analysis' });
  await expect(analysis.getByRole('heading', { name: 'Nothing to analyze yet' })).toBeVisible();
  await analysis.getByRole('button', { name: 'Search cards' }).click();
  await expect(appPage.getByRole('region', { name: 'Search' })).toBeVisible();
});

test('an empty deck on a phone leads back to the search', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 390, height: 844 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await appPage.getByRole('button', { name: 'New deck' }).first().click();
  await appPage.getByRole('dialog', { name: 'New deck' }).getByRole('button', { name: 'Create deck' }).click();
  await appPage.getByRole('button', { name: 'Deck', exact: true }).click();

  const deckPane = appPage.getByRole('region', { name: 'Current deck' });
  await deckPane.getByRole('button', { name: 'Search cards' }).click();
  await expect(appPage.getByRole('combobox', { name: 'Search cards...' })).toBeFocused();
});

test('small card types share a row of the grid', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My decks' }).click();
  await seedDecks(
    appPage,
    ['Mixed'],
    [
      stubCard({ name: 'Lightning Bolt' }),
      stubCard({ name: 'Goblin Guide', typeLine: 'Creature — Goblin Scout' }),
      stubCard({ name: 'Rift Bolt', typeLine: 'Sorcery' })
    ]
  );
  await appPage.reload();
  await appPage.getByRole('button', { name: 'My decks' }).click();
  await appPage.getByText('Mixed', { exact: true }).first().click();
  await appPage.getByRole('radio', { name: 'Grid', exact: true }).click();
  const groups = appPage.locator('.deck-grid-flow > div');
  await expect(groups).toHaveCount(3);
  const tops = await groups.evaluateAll((all) => all.map((group) => Math.round(group.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
});

test('the card that makes a deck legal stamps its seal, which leaves by itself', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  const mountains = Array.from({ length: 59 }, (_, index) => ({
    ...stubCard({ name: 'Mountain', typeLine: 'Basic Land \u2014 Mountain' }),
    deckEntryId: `mountain-${index}`
  }));
  await seedDecks(appPage, ['Sixty'], mountains);
  await appPage.reload();
  await appPage.getByRole('button', { name: /Sixty/ }).first().click();
  await appPage.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await appPage.getByRole('combobox', { name: 'Format' }).first().selectOption('modern');

  const seal = appPage.locator('.deck-ready');
  await expect(seal).toHaveCount(0);
  await appPage.getByRole('button', { name: 'Add a copy of Mountain' }).first().click();
  await expect(seal).toContainText('Deck ready');
  await expect(seal).toHaveCount(0);
});

test('a planeswalker leads a Brawl deck, and not a Commander one', async ({ appPage }) => {
  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  const mountains = Array.from({ length: 99 }, (_, index) => ({
    ...stubCard({ name: 'Mountain', typeLine: 'Basic Land \u2014 Mountain' }),
    deckEntryId: `mountain-${index}`
  }));
  const chandra = {
    ...stubCard({ name: 'Chandra', typeLine: 'Legendary Planeswalker \u2014 Chandra' }),
    deckEntryId: 'chandra'
  };
  await seedDecks(appPage, ['Arena'], [chandra, ...mountains]);
  await appPage.reload();
  await appPage.getByRole('button', { name: /Arena/ }).first().click();
  await appPage.getByRole('button', { name: 'Edit', exact: true }).first().click();
  const format = appPage.getByRole('combobox', { name: 'Format' }).first();
  await format.selectOption('brawl');

  const problems = appPage.locator('.alert-banner-danger');
  await expect(problems).toContainText('No commander chosen');
  await appPage.getByRole('button', { name: 'More options for Chandra' }).first().click();
  await appPage.getByRole('menuitem', { name: 'Set as commander' }).click();
  await expect(problems).toHaveCount(0);

  await appPage.getByRole('button', { name: 'Playtest' }).first().click();
  const simulator = appPage.getByRole('dialog', { name: 'Playtest' });
  await simulator.getByRole('button', { name: 'Free mulligan' }).click();
  await expect(simulator.getByRole('button', { name: 'Free mulligan' })).toHaveCount(0);
  await simulator.getByRole('button', { name: 'Keep hand' }).click();
  await expect(simulator.locator('.playtest-hand-card-size')).toHaveCount(7);
  await simulator.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(simulator).toHaveCount(0);

  await format.selectOption('commander');
  await expect(problems).toContainText('Chandra');
});

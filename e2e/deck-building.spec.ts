import { expect, test } from './fixtures';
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
    await appPage.getByRole('button', { name: 'Search', exact: true }).click();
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
    await searchPane.getByRole('button', { name: 'Search', exact: true }).click();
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
    // The text's own line boxes: a clamped name still lays out its hidden lines.
    const hidden = await name.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect().bottom - element.getBoundingClientRect().bottom;
    });
    expect(hidden).toBeLessThan(2);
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
  await appPage.getByRole('button', { name: 'Current deck' }).click();

  const deckPane = appPage.getByRole('region', { name: 'Current deck' });
  await deckPane.getByRole('button', { name: 'Search cards' }).click();
  await expect(appPage.getByRole('combobox', { name: 'Search cards...' })).toBeFocused();
});

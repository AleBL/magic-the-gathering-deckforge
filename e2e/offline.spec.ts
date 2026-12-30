import { expect, mockScryfall, stubCard, test } from './fixtures';
import type { Page } from '@playwright/test';
import { seedCollection, CARD_SELECTOR } from './seed';

/**
 * Phase 3: the app caches aggressively and shows an offline indicator, but what it *does*
 * when a Scryfall call fails mid-flow had never been exercised. Each journey below drops
 * the connection and asserts the app says so, rather than failing quietly or looking like
 * it returned an empty result.
 */

/**
 * `setOffline` alone is not enough: the fixtures fulfil Scryfall routes locally, so they
 * would keep answering. Aborting the route is what a dead connection actually looks like
 * to the app; `setOffline` is what `navigator.onLine` and the indicator read.
 */
async function goOffline(page: Page) {
  // Let the module graph finish arriving first. Under `vite dev` a lazy tab is served as many
  // separate requests, and one still in flight when the connection drops rejects for good —
  // `React.lazy` caches the rejection, so the whole section renders its error boundary and the
  // journey fails looking for a control that no longer exists. Waiting for an element to be
  // visible is not enough: it appears while the rest of the graph is still loading. This is the
  // one place `networkidle` is the right tool, because the network settling is literally the
  // precondition. In production the chunk is one precached file and none of this applies.
  await page.waitForLoadState('networkidle');

  await page.route('**/api.scryfall.com/**', (route) => route.abort('internetdisconnected'));
  await page.context().setOffline(true);
  // Wait for the app to have *noticed*: several of these paths branch on `navigator.onLine`,
  // and acting before it flips makes the journey race the browser instead of testing it.
  await expect(page.getByText("You're offline")).toBeVisible();
}

/**
 * The tokens tab only exists for a deck that holds something, and its controls only appear
 * for the working deck (a saved deck is read-only there). Search, add a copy, open the deck
 * pane, switch zone — the shortest path to the two token journeys below.
 */
async function openTokensTab(page: Page, cardName: string) {
  await page.getByRole('combobox', { name: 'Search cards...' }).fill(cardName);
  await page.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
  await page
    .getByRole('button', { name: /^Add .+ to / })
    .first()
    .click();
  await page.getByRole('button', { name: 'My Decks' }).click();
  await page.getByRole('tab', { name: /^Tokens/ }).click();
}

/** A card whose text names a token, which is what deck analysis looks for. */
const TOKEN_GENERATOR = stubCard({
  name: 'Krenko, Mob Boss',
  id: 'krenko-mob-boss',
  typeLine: 'Legendary Creature — Goblin Warrior',
  oracleText: 'Create X 1/1 red Goblin creature tokens, where X is the number of Goblins you control.'
});

test.describe('offline', () => {
  test('the app says it is offline', async ({ appPage }) => {
    await appPage.goto('/');
    await expect(appPage.getByText("You're offline")).toHaveCount(0);

    await goOffline(appPage);
  });

  // The failure mode this guards: an empty results grid reads as "no cards match", which
  // is a different thing from "we could not ask".
  test('a search that cannot reach Scryfall says so instead of looking empty', async ({ appPage }) => {
    await appPage.goto('/');
    await goOffline(appPage);

    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');

    // Deliberately not `offline|No cards found`: the empty state is the failure this test
    // exists to catch, so tolerating it would make the assertion unfalsifiable.
    await expect(appPage.getByText('You are offline.')).toBeVisible({ timeout: 20_000 });
    await expect(appPage.getByText('No cards found')).toHaveCount(0);
  });

  // Scryfall pauses whoever asks too much: the search says so and shows what this device has.
  test('a search Scryfall does not answer shows the cards of this device, and the retry brings the rest', async ({
    appPage
  }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await seedCollection(appPage, 12);
    await appPage.goto('/#search');
    await appPage.reload();
    await appPage.route('**/api.scryfall.com/cards/search*', (route) => route.fulfill({ status: 429, body: '' }));

    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('card 00003');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    await expect(appPage.getByText('Scryfall did not answer.')).toBeVisible({ timeout: 20_000 });
    await expect(appPage.getByRole('button', { name: 'Seeded Card 00003', exact: true })).toBeVisible();

    // A filter counts here too: a search by text alone used to list every card on the device.
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('');
    await appPage.getByLabel('Contains text').fill('flying');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    await expect(appPage.getByText('No card on this device matches this search.')).toBeVisible({ timeout: 20_000 });

    await mockScryfall(appPage);
    await appPage.getByRole('button', { name: 'Try again' }).click();
    await expect(appPage.getByRole('button', { name: 'Lightning Bolt', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(appPage.getByText('Scryfall did not answer.')).toBeHidden();
  });

  // The editions control only exists for a card in a deck being edited, so the journey has
  // to put one there — on a search result there is nothing to report against.
  test('the editions control reports a failed lookup rather than showing none', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    await appPage
      .getByRole('button', { name: /^Add .+ to / })
      .first()
      .click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();

    // The row's own interactive element, not the wrapper around it. `.deck-list-compact > *`
    // resolves to the div carrying the list's enter/leave animation, which is replaced as the
    // animation settles — Playwright kept losing it mid-click and retrying until the timeout.
    const deckRow = appPage
      .getByRole('region', { name: 'Current deck' })
      .getByRole('button', { name: 'Lightning Bolt', exact: true })
      .first();
    await expect(deckRow).toBeVisible();

    // Open and close the modal once while still online. Under `vite dev` its modules arrive as
    // separate requests, and one still in flight when the connection drops rejects for good —
    // React.lazy caches the rejection and the tab renders its error boundary instead. Warming
    // it keeps this journey measuring the editions control rather than the dev server.
    await deckRow.click();
    await expect(appPage.getByRole('dialog')).toBeVisible();
    await appPage.keyboard.press('Escape');
    await expect(appPage.getByRole('dialog')).toBeHidden();

    await goOffline(appPage);
    await deckRow.click();

    await expect(appPage.getByRole('dialog')).toBeVisible();
    // Not a toast: the message sits where the editions button would have been, because an
    // absent control is exactly what reads as "this card has only one printing".
    await expect(appPage.getByText('Failed to load other printings')).toBeVisible({ timeout: 20_000 });
  });

  test('a text import that cannot resolve cards reports it', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    // Wait for the tab to finish loading before pulling the plug: under `vite dev` its
    // modules are still arriving, and an import in flight fails for harness reasons.
    const importExport = appPage.getByRole('button', { name: /Import \/ Export/ });
    await expect(importExport).toBeVisible();

    await goOffline(appPage);
    await importExport.click();
    await appPage.getByRole('menuitem', { name: /text/i }).first().click();

    const dialog = appPage.getByRole('dialog');
    await dialog.getByRole('textbox').first().fill('4 Lightning Bolt');
    await dialog.getByRole('button', { name: 'Import', exact: true }).click();

    // Specifically not "check the names": offline, no name was ever looked up.
    // Shown twice — inline in the dialog and in the error dialog it raises.
    await expect(appPage.getByText(/No connection\. Check your internet/).first()).toBeVisible({ timeout: 20_000 });
    await expect(appPage.getByText(/check the names/)).toHaveCount(0);
  });

  // "No tokens found with this name" is the same lie the empty search grid tells: offline,
  // no name was ever looked up.
  test('a token search with no connection blames the connection, not the name', async ({ appPage }) => {
    await appPage.goto('/');
    await openTokensTab(appPage, 'bolt');

    const addToken = appPage.getByRole('button', { name: 'Add Token' });
    await expect(addToken).toBeVisible();

    await goOffline(appPage);
    await addToken.click();

    const dialog = appPage.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('textbox').first().fill('goblin');
    await dialog.getByRole('button', { name: 'Search', exact: true }).click();

    await expect(dialog.getByText(/No connection\. Check your internet/)).toBeVisible({ timeout: 20_000 });
    await expect(dialog.getByText('No tokens found with this name')).toHaveCount(0);
  });

  // Deck analysis resolves each generator's tokens over the network. With none reachable it
  // used to finish quietly, leaving "No tokens found for this card." on screen — a verdict
  // about the deck, from a lookup that never happened.
  test('deck analysis with no connection reports the failure instead of an empty verdict', async ({ appPage }) => {
    await mockScryfall(appPage, [TOKEN_GENERATOR]);
    await appPage.goto('/');
    await openTokensTab(appPage, 'krenko');

    const analyze = appPage.getByRole('button', { name: 'Analyze Deck' }).first();
    await expect(analyze).toBeVisible();

    await goOffline(appPage);
    await analyze.click();

    await expect(appPage.getByRole('alert').getByText(/No connection\. Check your internet/)).toBeVisible({
      timeout: 20_000
    });
  });

  /**
   * The other half of degrading well: the collection lives entirely in IndexedDB, so losing
   * the network must change nothing about it.
   *
   * Deliberately without switching tabs. Under `vite dev` each tab is fetched as ES modules
   * on demand and Playwright blocks the service worker that precaches them in production,
   * so an offline tab switch fails for reasons that do not exist in a real build. Testing
   * it here would assert the harness, not the app.
   */
  // The failed load is kept by the page, so "Try again" could never succeed: only a reload does.
  test('a page whose code did not arrive opens after a reload', async ({ appPage }) => {
    const code = '**/components/collection/CollectionManager*';
    await appPage.route(code, (route) => route.abort());
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await expect(appPage.getByText('Something went wrong')).toBeVisible();

    await appPage.unroute(code);
    await appPage.getByRole('button', { name: 'Reload', exact: true }).click();
    await expect(appPage.getByRole('button', { name: /Owned/ })).toBeVisible();
  });

  test('the collection keeps working with no connection', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await appPage.waitForTimeout(500);
    await seedCollection(appPage, 12);
    await appPage.reload();
    await appPage.getByRole('button', { name: 'Collection' }).click();
    await expect(appPage.locator(CARD_SELECTOR).first()).toBeVisible();

    await goOffline(appPage);

    await expect(appPage.getByText("You're offline")).toBeVisible();
    await expect(appPage.locator(CARD_SELECTOR)).toHaveCount(12);
    await expect(appPage.getByRole('button', { name: /Owned/ })).toContainText('12');

    // Not just still painted — still queryable, which is what proves IndexedDB is serving
    // it rather than the screen being frozen from before the disconnect.
    await appPage.getByPlaceholder('Card name…').fill('Seeded Card 00003');
    await expect(appPage.locator(CARD_SELECTOR)).toHaveCount(1);
  });
});

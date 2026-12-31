import { expect, test } from './fixtures';
import type { Page } from '@playwright/test';

/** The query Scryfall was actually asked for, read off the request the app made. */
async function capturedQuery(page: Page, act: () => Promise<void>) {
  const request = page.waitForRequest((req) => req.url().includes('/cards/search'));
  await act();
  const url = new URL((await request).url());
  return url.searchParams.get('q') ?? '';
}

/**
 * An empty search used to show every coloured card from A to Z. It now browses what Commander
 * plays most, under a row of starting points, and a starting point is a search like any other:
 * it lands in the box as Scryfall syntax, with its order in the sort.
 */
test.describe('where a search starts', () => {
  test('an empty search browses the most played Commander cards under the starting points', async ({ appPage }) => {
    const query = await capturedQuery(appPage, () => appPage.goto('/').then(() => undefined));

    expect(query).toContain('f:commander order:edhrec');
    await expect(appPage.getByRole('heading', { name: 'Where to start' })).toBeVisible();
    for (const name of ['Newest set', 'Up to $1', 'Cards I own', 'My wishlist']) {
      await expect(appPage.getByRole('button', { name })).toBeVisible();
    }
    await expect(appPage.getByRole('heading', { name: 'Popular in Commander' })).toBeVisible();
    // The browse list has its own order: there is no sort to offer for it.
    await expect(appPage.getByText('Sort by', { exact: true })).toBeHidden();
  });

  test('a starting point fills the box and the order, and searches at once', async ({ appPage }) => {
    await appPage.goto('/');
    await expect(appPage.getByRole('button', { name: 'Up to $1' })).toBeVisible();

    const query = await capturedQuery(appPage, () => appPage.getByRole('button', { name: 'Up to $1' }).click());

    expect(query).toContain('usd<=1 order:edhrec');
    await expect(appPage.getByRole('combobox', { name: 'Search cards...' })).toHaveValue('usd<=1');
    await expect(appPage.getByRole('heading', { name: 'Where to start' })).toBeHidden();
    await expect(appPage.getByRole('combobox', { name: 'Sort by' })).toHaveValue('edhrec');
  });

  test('clearing the search empties the box and goes back to the starting points', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'Up to $1' }).click();
    const box = appPage.getByRole('combobox', { name: 'Search cards...' });
    await expect(box).toHaveValue('usd<=1');

    await appPage.getByRole('button', { name: 'Clear the search' }).click();

    await expect(box).toHaveValue('');
    await expect(appPage.getByRole('heading', { name: 'Where to start' })).toBeVisible();
  });

  test('the wishlist starting point opens the collection on the wishlist', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My wishlist' }).click();

    await expect(appPage.getByRole('button', { name: /^Wishlist/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(appPage.getByRole('button', { name: /^Owned/ })).toHaveAttribute('aria-pressed', 'false');
  });
});

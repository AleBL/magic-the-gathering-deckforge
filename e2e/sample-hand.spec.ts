import { expect, test } from './fixtures';

test.describe('sample hand', () => {
  test('deals seven, mulligans to six and draws the next card', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    const addCopy = appPage.getByRole('button', { name: /^Add (a copy of|.+ to) / }).first();
    for (let copy = 0; copy < 10; copy += 1) await addCopy.click();

    await appPage.getByRole('button', { name: 'My decks' }).click();
    // The editor's left page switches between the search and the analysis: one of two options.
    await appPage.getByRole('radio', { name: /^Analysis$/ }).click();
    await appPage
      .getByRole('navigation', { name: 'Parts of the analysis' })
      .getByRole('button', { name: 'Sample hand', exact: true })
      .click();

    const hand = appPage.getByRole('list', { name: 'Sample hand' });
    await expect(hand.getByRole('listitem')).toHaveCount(7);
    // A hand is judged at one look: all seven on screen, still large enough to read.
    const first = (await hand.getByRole('img').first().boundingBox())!;
    const last = (await hand.getByRole('img').last().boundingBox())!;
    expect(first.width).toBeGreaterThan(160);
    expect(last.y + last.height).toBeLessThanOrEqual(900);

    await appPage.getByRole('button', { name: 'Mulligan to 6' }).click();
    await expect(hand.getByRole('listitem')).toHaveCount(6);

    await appPage.getByRole('button', { name: 'Draw a card' }).click();
    await expect(hand.getByRole('listitem')).toHaveCount(7);
    await expect(appPage.getByText('Too few lands: consider a mulligan')).toBeVisible();
    await expect(appPage.getByText('0 lands in 6 cards +1 drawn')).toBeVisible();
  });
});

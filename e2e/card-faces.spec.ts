import type { Page } from '@playwright/test';
import { expect, mockScryfall, stubCard, test } from './fixtures';

/** A card-shaped image: the shared stub is one square pixel, which fits whichever way it turns. */
const CARD_IMAGE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="488" height="680"><rect width="488" height="680"/></svg>';

const images = (side: string) => ({
  small: `https://cards.scryfall.io/small/${side}.jpg`,
  normal: `https://cards.scryfall.io/normal/${side}.jpg`,
  large: `https://cards.scryfall.io/large/${side}.jpg`
});

const TWO_SIDED = {
  ...stubCard({ name: 'Esika, God of the Tree // The Prismatic Bridge', id: 'esika' }),
  layout: 'modal_dfc',
  image_uris: undefined,
  card_faces: [
    { name: 'Esika, God of the Tree', type_line: 'Legendary Creature — God', image_uris: images('front') },
    { name: 'The Prismatic Bridge', type_line: 'Legendary Enchantment', image_uris: images('back') }
  ]
};

const SPLIT = {
  ...stubCard({ name: 'Expansion // Explosion', id: 'expansion', typeLine: 'Instant // Instant' }),
  layout: 'split',
  image_uris: images('split'),
  card_faces: [
    { name: 'Expansion', type_line: 'Instant', oracle_text: 'Copy target spell.', mana_cost: '{U/R}{U/R}' },
    { name: 'Explosion', type_line: 'Instant', oracle_text: 'X damage.', mana_cost: '{X}{U}{U}{R}{R}' }
  ]
};

async function searchFor(page: Page, card: object, text: string) {
  await mockScryfall(page, [card]);
  await page.route('**/cards.scryfall.io/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/svg+xml', body: CARD_IMAGE })
  );
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Search cards...' }).fill(text);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
}

test.describe('cards with two faces', () => {
  // Both sat in the art's bottom left corner, the seal on top of the button.
  test('the flip button of an owned card is in view and clear of the owned seal', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await searchFor(appPage, TWO_SIDED, 'esika');
    await appPage.getByRole('button', { name: 'Mark as owned' }).first().click();
    // With a deck open the results show the copies owned as a seal over the art.
    await appPage.getByRole('button', { name: /^Add .+ to / }).click();
    await appPage.mouse.move(5, 5);

    const flip = appPage.getByRole('button', { name: 'Flip card' });
    const seal = appPage.locator('.owned-seal');
    await expect(seal).toBeVisible();
    await expect(flip).toHaveCSS('opacity', '1');

    const [flipBox, sealBox] = [await flip.boundingBox(), await seal.boundingBox()];
    expect(sealBox!.x, 'the seal starts under the flip button').toBeGreaterThanOrEqual(flipBox!.x + flipBox!.width);

    await flip.click();
    await expect(flip).toHaveAttribute('aria-pressed', 'true');
  });

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 }
  ]) {
    // The image turned but its box stayed upright, and the column cut what stood past it.
    test(`a turned split card is whole at ${viewport.width}px`, async ({ appPage }) => {
      await appPage.setViewportSize(viewport);
      await searchFor(appPage, SPLIT, 'expansion');
      const dialog = appPage.getByRole('dialog');
      await expect(async () => {
        await appPage
          .getByRole('button', { name: 'Expansion // Explosion', exact: true })
          .first()
          .click({ force: true });
        await expect(dialog).toBeVisible({ timeout: 2000 });
      }).toPass();

      const art = dialog.getByRole('img', { name: 'Expansion // Explosion' });
      const upright = (await art.boundingBox())!;
      const turn = dialog.getByRole('button', { name: 'Rotate card' });
      await turn.click();
      await expect
        .poll(async () => {
          const box = (await art.boundingBox())!;
          return Math.round((box.width / box.height) * 10) / 10;
        })
        .toBe(1.4);

      const { cut, covered, width } = await art.evaluate((img) => {
        const box = img.getBoundingClientRect();
        const button = document.querySelector('[role="dialog"] button[aria-pressed="true"]')!.getBoundingClientRect();
        let clipped = 0;
        for (let el = img.parentElement; el; el = el.parentElement) {
          if (getComputedStyle(el).overflowX === 'visible') continue;
          const edge = el.getBoundingClientRect();
          clipped = Math.max(clipped, edge.left - box.left, box.right - edge.right);
        }
        return { cut: clipped, covered: button.top < box.bottom && button.bottom > box.top, width: box.width };
      });
      expect(cut, 'part of the turned card is cut off').toBeLessThanOrEqual(1);
      expect(covered, 'the rotate button covers the turned card').toBe(false);
      expect(width, 'a turned card should not be narrower than it was upright').toBeGreaterThan(upright.width);

      await turn.click();
      // Within a pixel or two: the first measure may catch the dialog still opening.
      await expect.poll(async () => Math.abs((await art.boundingBox())!.width - upright.width)).toBeLessThan(3);
    });
  }
});

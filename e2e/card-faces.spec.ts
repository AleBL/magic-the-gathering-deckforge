import type { Page } from '@playwright/test';
import { expect, mockScryfall, stubCard, test } from './fixtures';
import { ownFromSheet } from './seed';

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
  await page.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
}

test.describe('cards with two faces', () => {
  // Both sat in the art's bottom left corner, the seal on top of the button.
  test('the flip button of an owned card is in view and clear of the owned seal', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await searchFor(appPage, TWO_SIDED, 'esika');
    await ownFromSheet(appPage, TWO_SIDED.printed_name);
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
      const turn = dialog.getByRole('button', { name: 'Rotate card' });
      const ratio = async () => {
        const box = (await art.boundingBox())!;
        return Math.round((box.width / box.height) * 10) / 10;
      };
      // Printed lying down, it opens that way.
      await expect.poll(ratio).toBe(1.4);
      // The ratio rounds to that a few degrees before the end of the turn.
      await dialog.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)));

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

      await turn.click();
      await expect.poll(ratio).toBe(0.7);
      const upright = (await art.boundingBox())!;
      expect(width, 'a turned card should not be narrower than it is upright').toBeGreaterThan(upright.width);
    });
  }

  // The turned picture took the sheet and left the two halves a column cut at the right.
  test('a split card leaves its text a readable column beside it', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await searchFor(appPage, SPLIT, 'expansion');
    await appPage.getByRole('button', { name: 'Expansion // Explosion', exact: true }).first().click();
    const dialog = appPage.getByRole('dialog');
    const art = dialog.getByRole('img', { name: 'Expansion // Explosion' });
    await dialog.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)));
    const [picture, text] = [(await art.boundingBox())!, (await dialog.locator('.card-faces').boundingBox())!];
    expect(picture.width).toBeGreaterThan(480);
    expect(text.x).toBeGreaterThan(picture.x + picture.width);
    expect(text.width).toBeGreaterThan(300);
  });

  test('a translated split card lies down with its own picture, in the largest size it has', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    const portuguese = {
      ...SPLIT,
      id: 'expansion-pt',
      lang: 'pt',
      printed_name: 'Expansão // Explosão',
      image_status: 'lowres',
      image_uris: images('portuguese')
    };
    await searchFor(appPage, portuguese, 'expansion');
    await mockScryfall(appPage, [portuguese, { ...SPLIT, image_status: 'highres_scan' }]);
    await appPage.getByRole('button', { name: 'Expansão // Explosão', exact: true }).first().click();
    const art = appPage.getByRole('dialog').locator('.card-detail-image');
    await expect(art).toHaveAttribute('src', /\/large\/portuguese\.jpg/);
  });
});

// A result waits unseen for its picture; one that arrives, or fails, must not leave the card blank.
test('every result is seen in the end, turned cards and failed pictures too', async ({ appPage }) => {
  await mockScryfall(appPage, [
    stubCard(),
    TWO_SIDED,
    { ...stubCard({ name: 'Lost Art' }), image_uris: images('lost') }
  ]);
  await appPage.route('**/cards.scryfall.io/**', (route) =>
    route.request().url().includes('/lost.')
      ? route.abort()
      : route.fulfill({ status: 200, contentType: 'image/svg+xml', body: CARD_IMAGE })
  );
  await appPage.goto('/');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('god');
  await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
  const pictures = appPage.locator('img[data-settles]');
  await expect(pictures.nth(2)).toBeAttached();
  await expect
    .poll(() =>
      pictures.evaluateAll((all) => all.filter((picture) => getComputedStyle(picture).opacity !== '1').length)
    )
    .toBe(0);
});

// The switch lost to the arrival's own rule, so a result still slid in with the effects off.
test('results do not move in with the visual effects off', async ({ appPage }) => {
  await appPage.addInitScript(() => window.localStorage.setItem('deckforge_visual_effects', 'false'));
  await searchFor(appPage, stubCard(), 'bolt');
  const picture = appPage.locator('.card-arrives img[data-settles][data-loaded]').first();
  await expect(picture).toBeVisible();
  await expect(picture).toHaveCSS('animation-name', 'none');
  await expect(picture).toHaveCSS('opacity', '1');
});

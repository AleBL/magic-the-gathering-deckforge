import { expect, stubCard, test } from './fixtures';
import { seedDecks } from './seed';
import type { Page } from '@playwright/test';

const artOf = (name: string) => `https://cards.scryfall.io/art_crop/${name}.jpg`;
const card = (id: string, name: string) => ({ ...stubCard({ name }), id, image_uris: { art_crop: artOf(id) } });

// The header is tall for the art, and only its last strip stays over the cards.
for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 }
]) {
  test(`the open deck's art scrolls away and leaves a thin header at ${viewport.width}px`, async ({ appPage }) => {
    await appPage.setViewportSize(viewport);
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await seedDecks(
      appPage,
      ['Long'],
      Array.from({ length: 40 }, (_, index) => card(`card-${index}`, `Card ${index}`))
    );
    await appPage.reload();
    await appPage.getByRole('button', { name: /Long/ }).first().click();

    const header = appPage.locator('.panel-header-sticky');
    await expect(appPage.locator('.deck-header-art')).toBeVisible();
    await appPage.locator('.deck-row').last().scrollIntoViewIfNeeded();
    await expect(header).toHaveAttribute('data-stuck', 'true');
    await expect(appPage.locator('.deck-header-art')).toBeHidden();
    await expect(appPage.getByRole('heading', { name: 'Long' }).last()).toBeInViewport();

    const strip = await header.evaluate((el) => {
      const scroller = document.querySelector('.deck-preview-section')!.closest('.lg\\:overflow-y-auto')!;
      const top = Math.max(0, scroller.getBoundingClientRect().top);
      return el.getBoundingClientRect().bottom - top;
    });
    expect(strip).toBeLessThan(140);
  });
}

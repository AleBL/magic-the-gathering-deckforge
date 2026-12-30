import { readFileSync } from 'node:fs';
import { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { seedDecks } from './seed';

async function openExport(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  // Dexie must create the stores before the seed can write to them.
  await page.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(page, ['Export Me']);
  await page.reload();
  await page.getByRole('button', { name: 'My Decks' }).click();

  // Library rows keep every action in one menu, so export sits behind "More actions".
  await page
    .getByRole('button', { name: /^More actions Export Me$/i })
    .first()
    .click();
  await page.getByRole('menuitem', { name: /^Export$/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

/**
 * The `.dec` export writes a file through the browser's own download path, which no unit test
 * reaches: `deckToDecText` can be right while the download never fires.
 */
test.describe('deck export', () => {
  test('exporting a deck as .dec downloads the MTGO card list', async ({ appPage }) => {
    const dialog = await openExport(appPage);
    await dialog.getByRole('tab', { name: '.dec file' }).click();
    const download = await Promise.all([
      appPage.waitForEvent('download'),
      dialog.getByRole('button', { name: 'Download .dec' }).click()
    ]).then(([event]) => event);

    expect(download.suggestedFilename()).toBe('Export_Me.dec');

    const path = await download.path();
    const content = readFileSync(path, 'utf8');
    expect(content).toContain('// Export Me');
    expect(content).toContain('1 Lightning Bolt');
  });

  test('the export window shows what leaves, copies exactly that, and says so', async ({ appPage }) => {
    const dialog = await openExport(appPage);
    // Reading the clipboard back needs a permission only Chrome grants.
    await appPage.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text: string) => void Object.assign(window, { copied: text }) }
      });
    });

    await dialog.getByRole('tab', { name: 'MTG Arena' }).focus();
    await appPage.keyboard.press('ArrowDown');
    await expect(dialog.getByRole('tab', { name: 'Card list' })).toBeFocused();

    const shown = await dialog.getByRole('textbox').inputValue();
    expect(shown).toContain('1 Lightning Bolt');
    await dialog.getByRole('button', { name: 'Copy list' }).click();
    await expect(dialog.getByRole('button', { name: 'Copied' })).toBeVisible();
    expect(await appPage.evaluate(() => (window as unknown as { copied: string }).copied)).toBe(shown);
  });
});

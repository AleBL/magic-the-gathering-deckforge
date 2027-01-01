import type { Page } from '@playwright/test';
import { expect, mockScryfall, stubCard, test } from './fixtures';
import { seedDecks } from './seed';

async function editBurn(page: Page) {
  await page.addInitScript(() => window.localStorage.setItem('deckforge_dark_mode', 'true'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'My Decks' }).click();
  await seedDecks(page, ['Burn'], [stubCard()]);
  await page.reload();
  await page.getByRole('button', { name: /Burn/ }).first().click();
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
}

test('the formats are grouped by the size of deck they ask for', async ({ appPage }) => {
  await editBurn(appPage);
  const format = appPage.locator('.deck-edit-meta select');
  await expect(format.locator('optgroup')).toHaveCount(3);
  await expect(format.locator('optgroup[label="60 card decks"] > option[value="modern"]')).toHaveCount(1);
  await expect(format.locator('optgroup[label="100 card decks"] > option[value="commander"]')).toHaveCount(1);
  await expect(format.locator('optgroup[label="No rules"] > option[value="freeform"]')).toHaveCount(1);

  await format.selectOption('commander');
  await expect(format).toHaveValue('commander');
});

// The browser drew the open list: white on the dark page, in its own letters.
test('an open dropdown is drawn by the app, and the keyboard chooses in it', async ({ appPage }) => {
  await editBurn(appPage);
  test.skip(
    !(await appPage.evaluate(() => CSS.supports('appearance', 'base-select'))),
    'the browser keeps its own list'
  );
  const format = appPage.locator('.deck-edit-meta select');
  await format.focus();
  await appPage.keyboard.press('Space');
  await expect.poll(() => format.evaluate((select) => select.matches(':open'))).toBe(true);

  const list = await format.evaluate((select) => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.background = 'var(--color-surface-2)';
    const sheet = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return { sheet, background: getComputedStyle(select, '::picker(select)').backgroundColor };
  });
  expect(list.background).toBe(list.sheet);

  await appPage.keyboard.press('ArrowUp');
  await appPage.keyboard.press('Enter');
  await expect(format).not.toHaveValue('freeform');
});

// In the card sheet's narrow column the arrow stood over "Simplified Chinese (10)" from its middle on.
test('the language of the printings is read whole, with its count', async ({ appPage }) => {
  const print = (lang: string) => ({ ...stubCard({ id: `bolt-${lang}` }), oracle_id: 'oracle-bolt', lang });
  await mockScryfall(appPage, ['en', 'pt', 'zhs', 'zht'].map(print));
  await appPage.setViewportSize({ width: 1440, height: 900 });
  await appPage.goto('/');
  await appPage.locator('.card-image-button').first().click();

  const language = appPage.getByRole('dialog').getByRole('combobox', { name: 'Language' });
  await expect(language).toBeVisible();
  const { room, names } = await language.evaluate((select: HTMLSelectElement) => {
    const style = getComputedStyle(select);
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    return {
      room: select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
      names: [...select.options].map(({ text }) => ({ text, width: pen.measureText(text).width }))
    };
  });
  expect(names.map(({ text }) => text)).toContain('Simplified Chinese (1)');
  expect(names.filter(({ width }) => width > room)).toEqual([]);
});

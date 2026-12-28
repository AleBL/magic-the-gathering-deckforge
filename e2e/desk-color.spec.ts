import { expect, test } from './fixtures';

test('the desk color chosen in the settings repaints the header and is there after a reload', async ({ appPage }) => {
  await appPage.goto('/');
  const clothOf = () => appPage.evaluate(() => getComputedStyle(document.querySelector('header')!).backgroundColor);
  const green = await clothOf();

  await appPage.getByRole('button', { name: 'Profile & Settings' }).click();
  await appPage.getByText('Wine', { exact: true }).click();
  await expect.poll(clothOf).not.toBe(green);
  const wine = await clothOf();

  await appPage.reload();
  await expect.poll(clothOf).toBe(wine);
  await appPage.getByRole('button', { name: 'Profile & Settings' }).click();
  await expect(appPage.getByRole('radio', { name: 'Wine' })).toBeChecked();
});

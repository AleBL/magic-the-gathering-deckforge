import { expect, test } from './fixtures';

test('the app boots and lands on the search tab', async ({ appPage }) => {
  await appPage.goto('/');
  await expect(appPage.getByRole('banner')).toBeVisible();
});

// One unguarded read of a preference put the whole app on its error screen.
test('the app opens and works in a browser that blocks storage', async ({ appPage }) => {
  await appPage.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Access is denied for this document.', 'SecurityError');
      }
    });
  });
  const errors: string[] = [];
  appPage.on('pageerror', (error) => errors.push(error.message));

  await appPage.goto('/');
  await appPage.getByRole('button', { name: 'My Decks' }).click();
  await expect(appPage.getByRole('button', { name: 'New deck' }).first()).toBeVisible();
  await appPage.getByRole('button', { name: 'My Collection' }).click();
  await expect(appPage.getByRole('button', { name: 'Add cards' }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { _electron as electron, expect, test, type ElectronApplication, type Page } from '@playwright/test';

/**
 * The only test in the suite that runs the Electron main process and the preload script.
 * Everything else drives `yarn dev:web` in a plain browser, where neither file exists, so a
 * green web suite says nothing about electron/.
 *
 * Opt-in, one app boot for the whole file: `ELECTRON_E2E=1 yarn test:e2e`.
 */

// Electron needs a display server. WSL provides one through WSLg and desktop Linux through
// X or Wayland; a bare CI container provides neither, and there the honest outcome is a
// skip rather than a launch timeout dressed up as a product failure.
const NO_DISPLAY = process.platform === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY;

test.describe.configure({ mode: 'serial' });

let app: ElectronApplication;
let page: Page;
/** A profile of its own: the app allows one window per profile, and the developer's may be open. */
let profile: string;
let launch: { args: string[]; cwd: string; env: Record<string, string> };

/** What the document looked like at the first moment the loading overlay existed. */
let overlayAtBoot: { background: string; dots: number; styleTags: number };

const cspViolations: string[] = [];

test.beforeAll(async () => {
  test.skip(NO_DISPLAY, 'no display available for Electron');

  // `config.rootDir` is the test directory, not the project root: the build output and the
  // package.json that names the Electron entry point live one level up, next to the config.
  const projectRoot = dirname(test.info().config.configFile ?? '');

  // The app is launched over the build output, not over sources: `main` in package.json
  // points at dist-electron/index.js and the window loads dist-vite/index.html from
  // file://, which is also what puts the production CSP in play.
  for (const artifact of ['dist-electron/index.js', 'dist-electron/preload.js', 'dist-vite/index.html']) {
    if (!existsSync(join(projectRoot, artifact))) {
      throw new Error(`Missing ${artifact}. Run \`yarn build\` before the desktop boot spec.`);
    }
  }

  // VS Code's integrated terminal exports ELECTRON_RUN_AS_NODE=1. Inherited by the launch it
  // turns the Electron binary into a plain Node, which then rejects Playwright's own
  // debugging flags and the run dies before the app exists.
  const env = { ...process.env } as Record<string, string>;
  delete env.ELECTRON_RUN_AS_NODE;

  profile = mkdtempSync(join(tmpdir(), 'deckforge-e2e-'));
  launch = {
    env,
    args: [
      '.',
      `--user-data-dir=${profile}`,
      // Chromium refuses to start its sandbox as uid 0. Containers and WSL images that run
      // as root would otherwise fail at launch; this concerns the OS sandbox of the test
      // run, not `webPreferences.sandbox`, which stays on. GitHub's Ubuntu runners block the
      // user namespaces it needs, so CI goes without it too.
      ...(process.getuid?.() === 0 || process.env.CI ? ['--no-sandbox'] : [])
    ],
    cwd: projectRoot
  };
  app = await electron.launch(launch);

  page = await app.firstWindow();

  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) cspViolations.push(message.text());
  });

  // Polled inside the page so the overlay is read at the first frame it exists. The preload
  // appends it on `readystatechange`, long before the React bundle finishes executing, but
  // the window between that and `removeLoading` belongs to the app, not to the test.
  const probe = await page.waitForFunction(() => {
    const overlay = document.querySelector('#loading-to-remove');
    if (!overlay) return null;
    return {
      // The stylesheet is a <link> in index.html now, so the evidence that it arrived
      // before the overlay painted is the overlay's own computed background.
      background: getComputedStyle(overlay).backgroundColor,
      dots: overlay.querySelectorAll('.sk-chase .sk-chase-dot').length,
      styleTags: document.querySelectorAll('style').length
    };
  });
  // The `null` above is the "keep polling" signal, so it cannot be the settled value; the
  // guard is here because the returned handle is typed with it anyway.
  const observed = await probe.jsonValue();
  if (!observed) throw new Error('waitForFunction settled without an overlay');
  overlayAtBoot = observed;
});

test.afterAll(async () => {
  await app?.close();
  if (profile) rmSync(profile, { recursive: true, force: true });
});

test('the preload paints the loading overlay before the app mounts', () => {
  // #1e3a2f, the wrapper background from src/style/loader.css.
  expect(overlayAtBoot.background).toBe('rgb(30, 58, 47)');
  expect(overlayAtBoot.dots).toBe(6);
});

test('the preload styles the overlay without injecting a <style> element', () => {
  // The whole point of moving the spinner CSS into src/style/loader.css: an injected
  // <style> is inline style, and while style-src still carries 'unsafe-inline' for
  // useProxyPrint, nothing else would fail if the injection came back. This assertion is
  // the only thing standing between that and a silent regression.
  expect(overlayAtBoot.styleTags).toBe(0);
});

test('the loading overlay is gone once the app mounts', async () => {
  // The renderer posts `removeLoading` from an effect after the first render, so the
  // overlay disappearing is also the evidence that React mounted at all.
  await page.waitForFunction(() => !document.querySelector('#loading-to-remove'));

  await expect(page.getByRole('banner')).toBeVisible();
});

test('booting the desktop app violates no CSP directive', () => {
  expect(cspViolations).toEqual([]);
});

// A second copy could not open the profile's database, and showed an app with no decks at all.
test('opening the app again leaves one window, on the same profile', async () => {
  const executable = await app.evaluate(() => process.execPath);
  const second = spawn(executable, launch.args, { cwd: launch.cwd, env: launch.env, stdio: 'ignore' });
  const code = await new Promise((resolve) => {
    second.on('exit', resolve);
  });

  expect(code).toBe(0);
  expect(app.windows()).toHaveLength(1);
});

test('a newer version is announced once, and stays in the menu', async () => {
  await app
    .context()
    .route('https://api.github.com/**', (route) =>
      route.fulfill({ contentType: 'application/json', body: JSON.stringify({ tag_name: 'v99.0.0' }) })
    );
  // Pinned to English, and as if the first boot above had found nothing.
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('deckforge_language', 'en');
  });
  await app.evaluate(({ shell }) => {
    shell.openExternal = async (url) => {
      (globalThis as { opened?: string }).opened = url;
    };
  });

  await page.reload();
  await expect(page.getByText('Version 99.0.0 is out')).toBeVisible();
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  await expect
    .poll(() => app.evaluate(() => (globalThis as { opened?: string }).opened))
    .toMatch(/^https:\/\/github\.com\/.+\/releases\/latest$/);

  await page.reload();
  await page.getByRole('button', { name: 'Profile & settings' }).click();
  await expect(page.getByRole('link', { name: 'Download version 99.0.0' })).toBeVisible();
  await expect(page.getByText('Version 99.0.0 is out')).toBeHidden();
  expect(cspViolations).toEqual([]);
});

test('the window opens again at the size it was left', async () => {
  const size = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getSize());
  expect(await size()).not.toEqual([1000, 700]);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1000, 700));
  await app.close();

  app = await electron.launch(launch);
  await app.firstWindow();
  await expect.poll(size).toEqual([1000, 700]);
});

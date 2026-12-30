import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { chromium, expect, test } from '@playwright/test';

/**
 * Boots what `yarn pack:app` packed. The other desktop spec runs the build output with the
 * development Electron, so it stays green when the package itself is broken: a module the main
 * process needs but that is not in `dependencies`, or an app.asar the locked binary rejects.
 */

const NO_DISPLAY = !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY;

let app: ChildProcess;
let profile: string;

test.afterAll(async () => {
  if (app?.exitCode === null) {
    const closed = new Promise((resolve) => app.once('exit', resolve));
    app.kill();
    await closed;
  }
  if (profile) rmSync(profile, { recursive: true, force: true });
});

test('the packaged app opens on its first screen', async () => {
  const projectRoot = dirname(test.info().config.configFile ?? '');
  const executable = join(projectRoot, 'dist/linux-unpacked/magic-the-gathering-deckforge');
  test.skip(process.platform !== 'linux' || NO_DISPLAY, 'drives the Linux package, on a display');
  // In CI a missing package is a failure: a skip there would hide that packaging broke.
  test.skip(!process.env.CI && !existsSync(executable), 'run `yarn pack:app` first');

  profile = mkdtempSync(join(tmpdir(), 'deckforge-packaged-'));
  // Not `_electron.launch`: it needs `--inspect`, which the package's fuses turn off.
  app = spawn(
    executable,
    [
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      ...(process.getuid?.() === 0 || process.env.CI ? ['--no-sandbox'] : [])
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );
  const endpoint = await new Promise<string>((resolve, reject) => {
    let output = '';
    app.stderr?.on('data', (chunk: Buffer) => {
      output += chunk.toString();
      const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) resolve(match[1]);
    });
    app.once('error', reject);
    app.once('exit', (code) => reject(new Error(`The packaged app closed with code ${code}:\n${output}`)));
  });

  const browser = await chromium.connectOverCDP(endpoint);
  const [context] = browser.contexts();
  const page = context.pages()[0] ?? (await context.waitForEvent('page'));

  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.locator('#loading-to-remove')).toHaveCount(0);
  await browser.close();
});

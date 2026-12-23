import { execFileSync, spawnSync } from 'node:child_process';

import { expect, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

// A keyboard's media keys reach an app through the system's media controls: Now Playing on a Mac,
// MPRIS on Linux. Chromium serves both the same way, so pressing them over MPRIS tries the path
// the keys take.
test.skip(spawnSync('dbus-daemon', ['--version']).status !== 0, 'D-Bus is not installed here.');

test('the keyboard’s media keys play, pause and skip what a tab plays', async (): Promise<void> => {
  const [address, daemon]: ReadonlyArray<string> = execFileSync(
    'dbus-daemon',
    ['--session', '--fork', '--print-address=1', '--print-pid=1'],
    { encoding: 'utf8' },
  ).split('\n');
  const environment: Record<string, string> = { DBUS_SESSION_BUS_ADDRESS: address ?? '' };
  const dbus = (...args: ReadonlyArray<string>): string =>
    execFileSync('dbus-send', ['--session', '--print-reply', ...args], {
      encoding: 'utf8',
      env: { ...process.env, ...environment },
    });
  const player = (): string | undefined =>
    /org\.mpris\.MediaPlayer2\.[\w.]+/.exec(
      dbus('--dest=org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus.ListNames'),
    )?.[0];
  const press = (key: string): void => {
    dbus(`--dest=${player() ?? ''}`, '/org/mpris/MediaPlayer2', `org.mpris.MediaPlayer2.Player.${key}`);
  };
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch(undefined, environment);
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/player'));
    const page: Page = await ui.webPage('/player');
    await page.locator('#play').click();
    const isPaused = async (): Promise<boolean> =>
      page.locator('#sound').evaluate((sound: HTMLAudioElement): boolean => sound.paused);
    await expect.poll(isPaused).toBe(false);
    await expect.poll(player).toBeDefined();
    // The keys work whatever Orbit shows, as from another part.
    await orbit.window.getByTestId('part-mail').click();

    press('PlayPause');
    await expect.poll(isPaused).toBe(true);
    press('PlayPause');
    await expect.poll(isPaused).toBe(false);
    press('Next');
    await expect(page.locator('#next')).toHaveText('1');
    press('Previous');
    await expect(page.locator('#previous')).toHaveText('1');
  } finally {
    await orbit.dispose();
    await site.stop();
    process.kill(Number(daemon));
  }
});

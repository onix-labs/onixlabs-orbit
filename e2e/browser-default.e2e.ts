import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { chooseFromSidebarMenu } from './sidebar-menu';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

/** Hands Orbit a link as macOS does when another app opens one with Orbit as the browser. */
async function openFromAnotherApp(orbit: OrbitApp, url: string): Promise<void> {
  await orbit.application.evaluate(({ app }, link: string): void => {
    app.emit('open-url', { preventDefault: (): void => undefined }, link);
  }, url);
}

test('opens a link from another app as a tab, from whatever part is showing', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await expect(orbit.window).toHaveURL(/\/settings/);
    await openFromAnotherApp(orbit, site.url('/a'));
    await expect(orbit.window).toHaveURL(/\/browser/);
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);

    // A second launch with a link (as on Windows and Linux) opens it here too.
    await orbit.application.evaluate(({ app }, link: string): void => {
      app.emit('second-instance', {}, ['Orbit', link], '/');
    }, site.url('/b'));
    await expect(ui.tabs.filter({ hasText: 'Page B' })).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('refuses odd links from outside Orbit', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await expect(ui.tabs).toHaveCount(1);
    for (const url of [
      'file:///etc/passwd',
      'javascript:alert(document.cookie)',
      'https://bank.example@evil.example/',
      `https://example.com/${'a'.repeat(10_000)}`,
    ]) {
      await openFromAnotherApp(orbit, url);
    }
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 1000);
    });
    await expect(ui.tabs).toHaveCount(1);
    expect(await ui.webAddresses()).not.toContainEqual(expect.stringMatching(/^(file|javascript):|evil\.example/));
  } finally {
    await orbit.dispose();
  }
});

test('opens an .html file opened from Finder or the Dock as a tab, and nothing else', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-e2e-pages-'));
  const first: string = join(folder, 'first.html');
  const second: string = join(folder, 'Second Page.htm');
  const disguised: string = join(folder, 'disguised.html');
  await writeFile(first, '<title>Local First</title><p>first</p>');
  await writeFile(second, '<title>Local Second</title><p>second</p>');
  await writeFile(join(folder, 'secret.txt'), 'secret');
  await symlink(join(folder, 'secret.txt'), disguised);
  // Launched with a page (as Windows and Linux do; a Mac sends `open-file` instead).
  const orbit: OrbitApp = await OrbitApp.launch(undefined, {}, [first]);
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await expect(ui.tabs.filter({ hasText: 'Local First' })).toHaveCount(1);

    // Opened from Finder or dropped on the Dock icon while Orbit runs, from whatever part shows.
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await expect(orbit.window).toHaveURL(/\/settings/);
    await orbit.application.evaluate(({ app }, path: string): void => {
      app.emit('open-file', { preventDefault: (): void => undefined }, path);
    }, second);
    await expect(orbit.window).toHaveURL(/\/browser/);
    await expect(ui.tabs.filter({ hasText: 'Local Second' })).toHaveCount(1);
    const count: number = await ui.tabs.count();

    // Anything that is not a page file the user opened is refused.
    for (const path of [disguised, '/etc/passwd', join(folder, 'missing.html'), 'relative.html', folder]) {
      await orbit.application.evaluate(({ app }, opened: string): void => {
        app.emit('open-file', { preventDefault: (): void => undefined }, opened);
      }, path);
    }
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 1000);
    });
    await expect(ui.tabs).toHaveCount(count);
    expect(await ui.webAddresses()).not.toContainEqual(expect.stringMatching(/secret|disguised|passwd/));
  } finally {
    await orbit.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});

test('says in Settings that only the installed Orbit can be the default browser', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Browser' }).click();
    await expect(orbit.window.getByTestId('default-browser-state')).toContainText('installed Orbit');
  } finally {
    await orbit.dispose();
  }
});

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

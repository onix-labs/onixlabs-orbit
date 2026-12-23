import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite, trackerCookies } from './browser-site';
import { chooseMenuItem } from './choose-menu-item';
import { pressDialogButton } from './press-dialog-button';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { closeSettings } from './settings-window';
import { chooseFromSidebarMenu } from './sidebar-menu';

async function openBrowserSettings(window: Page): Promise<void> {
  await chooseFromSidebarMenu(window, 'part-settings');
  await window.getByRole('tab', { name: 'Browser' }).click();
}

/** Opens the page with the tracking pixel, and answers with the cookies the pixel's request carried. */
async function visitTrackedPage(ui: OrbitUi, site: BrowserSite): Promise<string> {
  const before: number = trackerCookies.length;
  await ui.go(site.url(`/embeds-tracker?${String(Date.now())}`));
  await expect.poll((): number => trackerCookies.length, { timeout: 10_000 }).toBeGreaterThan(before);
  return trackerCookies.at(-1) ?? '';
}

test('holds back other sites’ cookies when asked, and lets them through on a site made an exception', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  const port: string = new URL(site.origin).port;
  try {
    // localhost gets a cookie of its own, as a tracker's own site would.
    await ui.go(`http://localhost:${port}/set-tracker-cookie`);
    await expect(ui.tabs.filter({ hasText: 'Tracker home' })).toHaveCount(1);
    // Off by default: the pixel on another site's page carries it, as in other browsers.
    expect(await visitTrackedPage(ui, site)).toContain('tracker=followed');

    await openBrowserSettings(orbit.window);
    await orbit.window.getByTestId('block-third-party-cookies').click();
    await expect(orbit.window.getByTestId('block-third-party-cookies').getByRole('switch')).toBeChecked();
    // The site data list names localhost with its cookies.
    await expect(orbit.window.getByTestId('cookie-sites')).toContainText('localhost');
    await closeSettings(orbit.window);
    await orbit.window.getByTestId('part-browser').click();

    const blocked: string = await visitTrackedPage(ui, site);
    expect(blocked).toBe('');

    // The padlock lets them through on 127.0.0.1, and the page reloads with them.
    await orbit.window.getByTestId('padlock').click();
    const menu: Page = await ui.interactivePopup();
    await expect(menu.getByText('Connection is not secure')).toBeVisible();
    await chooseMenuItem(menu, 'toggle-third-party-cookies');
    await expect.poll((): string => trackerCookies.at(-1) ?? '', { timeout: 10_000 }).toContain('tracker=followed');

    // Clearing localhost's data from its own padlock removes its cookies.
    await ui.go(`http://localhost:${port}/a`);
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);
    await orbit.window.getByTestId('padlock').click();
    await chooseMenuItem(await ui.interactivePopup(), 'clear-site-data');
    await pressDialogButton(await ui.interactivePopup(), 'clear');
    await expect
      .poll(
        async (): Promise<number> =>
          orbit.application.evaluate(
            async ({ session }): Promise<number> =>
              (await session.fromPartition('persist:browser').cookies.get({ domain: 'localhost' })).length,
          ),
        { timeout: 10_000 },
      )
      .toBe(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('tries plain pages securely first, and opens one over http only when the user says so', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const port: string = new URL(site.origin).port;
  // A name that isn't this computer's own, so it is upgraded; it leads to the plain test site.
  const orbit: OrbitApp = await OrbitApp.launch(undefined, {}, [
    '--host-resolver-rules=MAP plain.orbit-test 127.0.0.1',
  ]);
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await openBrowserSettings(orbit.window);
    await orbit.window.getByTestId('https-first').click();
    await expect(orbit.window.getByTestId('https-first').getByRole('switch')).toBeChecked();
    await closeSettings(orbit.window);
    await orbit.window.getByTestId('part-browser').click();

    await ui.go(`http://plain.orbit-test:${port}/a`);
    const errorPage: Locator = orbit.window.getByTestId('error-page');
    await expect(errorPage).toContainText('plain.orbit-test doesn’t offer a secure connection');
    await orbit.window.getByTestId('error-proceed-insecure').click();
    await expect(errorPage).toHaveCount(0);
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);

    // The choice holds for the site until Orbit quits.
    await ui.go(`http://plain.orbit-test:${port}/b`);
    await expect(ui.tabs.filter({ hasText: 'Page B' })).toHaveCount(1);
    // This computer's own addresses are never upgraded.
    await ui.go(site.url('/c'));
    await expect(ui.tabs.filter({ hasText: 'Page C' })).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { closeSettings } from './settings-window';
import { chooseFromSidebarMenu } from './sidebar-menu';

async function openBrowserSettings(window: Page): Promise<void> {
  await chooseFromSidebarMenu(window, 'part-settings');
  await window.getByRole('tab', { name: 'Browser' }).click();
}

test('switches the colour scheme between light, dark and the system’s', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByText('Dark', { exact: true }).click();
    await expect(orbit.window.locator('html')).toHaveAttribute('data-color-scheme', 'dark');
    await orbit.window.getByText('Light', { exact: true }).click();
    await expect(orbit.window.locator('html')).toHaveAttribute('data-color-scheme', 'light');
  } finally {
    await orbit.dispose();
  }
});

test('keeps web pages on the system’s theme when they should not follow Orbit’s', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  const themeSource = async (): Promise<string> =>
    orbit.application.evaluate(({ nativeTheme }): string => nativeTheme.themeSource);
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByText('Dark', { exact: true }).click();
    await expect.poll(themeSource).toBe('dark');
    // The native input is hidden behind the switch drawn for it, so the switch is clicked.
    await orbit.window.getByTestId('pages-follow-theme').click();
    await expect(orbit.window.getByTestId('pages-follow-theme').getByRole('switch')).not.toBeChecked();
    await expect.poll(themeSource).toBe('system');
    // Orbit's own pages keep the scheme chosen.
    await expect(orbit.window.locator('html')).toHaveAttribute('data-color-scheme', 'dark');
  } finally {
    await orbit.dispose();
  }
});

test('chooses the reminder new to-dos get on the To-dos tab', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'To-dos' }).click();
    await orbit.window.getByTestId('timed-reminder').getByText('10 minutes before').click();
    await expect(orbit.window.getByTestId('segment-ten-minutes-before')).toBeChecked();
    await closeSettings(orbit.window);
    await orbit.window.getByTestId('part-todos').click();
    await orbit.window.getByTestId('list-To-dos').click();
    const quickAdd: Locator = orbit.window.getByTestId('quick-add').locator('input');
    await quickAdd.fill('Call mum tomorrow 5pm');
    await quickAdd.press('Enter');
    await orbit.window.getByTestId('open-Call mum').click();
    await expect(orbit.window.getByTestId('detail-reminder').locator('input')).toHaveValue(/T16:50$/);
  } finally {
    await orbit.dispose();
  }
});

test('shows the pretend account on the Accounts tab', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    await expect(orbit.window.getByTestId('account-pretend')).toContainText('you@orbit.example');
  } finally {
    await orbit.dispose();
  }
});

test('opens new windows, and new tabs when chosen, on the home page chosen in Settings', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await openBrowserSettings(orbit.window);
    const homePage: Locator = orbit.window.getByTestId('home-page').locator('input');
    await homePage.fill('not an address');
    await orbit.window.getByTestId('save-home-page').click();
    await expect(orbit.window.getByTestId('home-page')).toContainText('Enter a web address');
    await homePage.fill(site.url('/a'));
    await orbit.window.getByTestId('save-home-page').click();
    await expect(orbit.window.getByText('Home page saved')).toBeVisible();

    // New tabs show Orbit's new tab page until the home page is chosen for them.
    await orbit.window.getByTestId('new-tab-shows').locator('select').selectOption('home-page');
    await closeSettings(orbit.window);
    await orbit.window.getByTestId('part-browser').click();
    await orbit.window.getByTestId('new-tab').click();
    await expect(ui.tabs).toHaveCount(2);
    await expect(orbit.window.getByTestId('address')).toHaveValue(site.url('/a'));
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);

    await ui.chooseMenuItem('File', 'New Window');
    await expect
      .poll(
        async (): Promise<number> =>
          (await ui.webAddresses()).filter((url: string): boolean => url === site.url('/a')).length,
      )
      .toBe(2);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('searches with the engine chosen in Settings, kept across a restart', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const first: OrbitApp = await OrbitApp.launch();
  try {
    await openBrowserSettings(first.window);
    const engine: Locator = first.window.getByTestId('search-engine').locator('select');
    await expect(engine).toHaveValue('duckduckgo');
    await engine.selectOption('custom');
    const address: Locator = first.window.getByTestId('custom-search-url').locator('input');
    await address.fill('https://find.example/');
    await first.window.getByTestId('save-custom-search').click();
    await expect(first.window.getByTestId('custom-search-url')).toContainText('with %s');
    await address.fill(site.url('/search?q=%s'));
    await first.window.getByTestId('save-custom-search').click();
    await expect(first.window.getByText('Search engine saved')).toBeVisible();
    // Search suggestions can be switched off, so nothing typed leaves the computer.
    await first.window.getByTestId('search-suggestions').click();
    await expect(first.window.getByTestId('search-suggestions').getByRole('switch')).not.toBeChecked();

    await closeSettings(first.window);
    await first.window.getByTestId('part-browser').click();
    const ui: OrbitUi = new OrbitUi(first);
    await ui.go('comet tails');
    await expect(ui.tabs.filter({ hasText: 'Results for comet tails' })).toHaveCount(1);
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      await openBrowserSettings(second.window);
      await expect(second.window.getByTestId('search-engine').locator('select')).toHaveValue('custom');
      await expect(second.window.getByTestId('custom-search-url').locator('input')).toHaveValue(
        site.url('/search?q=%s'),
      );
      await expect(second.window.getByTestId('search-suggestions').getByRole('switch')).not.toBeChecked();
      await second.window.getByTestId('search-engine').locator('select').selectOption('bing');
      await closeSettings(second.window);
      await second.window.getByTestId('part-browser').click();
      await new OrbitUi(second).go('orbit');
      await expect
        .poll(async (): Promise<ReadonlyArray<string>> => new OrbitUi(second).webAddresses())
        .toContainEqual(expect.stringContaining('https://www.bing.com/search?q=orbit'));
    } finally {
      await second.dispose();
    }
  } finally {
    await site.stop();
  }
});

test('gives a site the identity chosen in Site compatibility, and lists the built-in rule', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await openBrowserSettings(orbit.window);
    await expect(orbit.window.getByTestId('user-agent-rule-web.whatsapp.com')).toContainText('Built in');
    await orbit.window.getByTestId('user-agent-rule-host').locator('input').fill('127.0.0.1');
    await orbit.window.getByTestId('user-agent-rule-preset').locator('select').selectOption('safari');
    await orbit.window.getByTestId('add-user-agent-rule').click();
    await expect(orbit.window.getByTestId('user-agent-rule-127.0.0.1')).toBeVisible();

    await closeSettings(orbit.window);
    await orbit.window.getByTestId('part-browser').click();
    await ui.go(site.url('/ua'));
    const page: Page = await ui.webPage('/ua');
    await expect(page.locator('#agent')).toContainText('Version/18.0 Safari/605.1.15');
    await expect(page.locator('#agent')).not.toContainText('Orbit');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('imports Neo’s bookmarks and history once, and docks the apps Neo had', async (): Promise<void> => {
  // A folder shaped like Neo's, which an unpackaged Orbit is pointed at instead of Neo's own.
  const neo: string = await mkdtemp(join(tmpdir(), 'orbit-neo-'));
  await writeFile(
    join(neo, 'bookmarks.json'),
    JSON.stringify([
      { id: 'a', kind: 'bookmark', title: 'Neo bookmark', url: 'https://neo.example/' },
      {
        id: 'b',
        kind: 'folder',
        title: 'Reading',
        children: [{ id: 'c', kind: 'bookmark', title: 'Article', url: 'https://neo.example/article' }],
      },
    ]),
  );
  await writeFile(
    join(neo, 'history.json'),
    JSON.stringify([{ url: 'https://neo.example/visited', title: 'Visited in Neo', visitedAt: 1_763_459_000_000 }]),
  );
  await writeFile(
    join(neo, 'configuration.json'),
    JSON.stringify({ dockedViews: [{ baseUrl: 'https://chat.neo.example/', icon: '', title: 'Neo chat' }] }),
  );
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { ORBIT_NEO_DATA_DIR: neo });
  try {
    await openBrowserSettings(orbit.window);
    await orbit.window.getByTestId('import-from-neo').click();
    await expect(orbit.window.getByTestId('neo-import-result')).toContainText('Imported 2 bookmarks and 1 visit');
    await orbit.window.getByTestId('import-from-neo').click();
    await expect(orbit.window.getByTestId('neo-import-result')).toContainText('Imported 0 bookmarks and 0 visits');
    await expect(orbit.window.getByTestId('neo-import-result')).toContainText('so left out: 2 bookmarks, 1 visit');
    await expect(orbit.window.getByTestId('neo-dock-Neo chat')).toBeVisible();
    await orbit.window.getByTestId('dock-neo-apps').click();
    await closeSettings(orbit.window);
    await expect(orbit.window.getByTestId('dock-app-Neo chat')).toBeVisible();

    await orbit.window.getByTestId('part-browser').click();
    await new OrbitUi(orbit).go('orbit://bookmarks');
    await expect(orbit.window.getByTestId('bookmarks-page')).toContainText('Imported from Neo');
  } finally {
    await orbit.dispose();
    await rm(neo, { recursive: true, force: true });
  }
});

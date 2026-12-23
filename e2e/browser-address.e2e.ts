import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { chooseMenuItem } from './choose-menu-item';
import { closeSettings } from './settings-window';
import { chooseFromSidebarMenu } from './sidebar-menu';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

function tab(orbit: OrbitApp, title: string): Locator {
  return orbit.window.locator('[data-testid^="tab-tab-"]').filter({ hasText: title });
}

test('fills in a site the user has been to as they type, and goes there on Return', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
    await orbit.window.getByTestId('new-tab').click();
    // As a person would, types once the new tab shows: before then the address bar is the last tab's.
    await expect(orbit.window.getByTestId('new-tab-page')).toBeVisible();
    const address: Locator = orbit.window.getByTestId('address');
    await address.pressSequentially('127.0');
    const host: string = new URL(site.origin).host;
    await expect(address).toHaveValue(host);
    await address.press('Enter');
    await expect(tab(orbit, 'Not found')).toHaveCount(1);

    // Backspace takes the filled-in part away rather than fighting the user.
    await orbit.window.getByTestId('new-tab').click();
    await expect(orbit.window.getByTestId('new-tab-page')).toBeVisible();
    await address.pressSequentially('127.0');
    await expect(address).toHaveValue(host);
    await address.press('Backspace');
    await expect(address).toHaveValue('127.0');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('offers to switch to a page already open in another tab', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
    await orbit.window.getByTestId('new-tab').click();
    await ui.go(site.url('/b'));
    await expect(tab(orbit, 'Page B')).toHaveCount(1);
    await orbit.window.getByTestId('address').fill('Page A');
    const passive: Page = await ui.passivePopup();
    const rows: Locator = passive.locator('[data-testid^="suggestion-"]');
    await expect(rows.filter({ hasText: site.url('/a') })).toBeVisible();
    const texts: ReadonlyArray<string> = await rows.allTextContents();
    const index: number = texts.findIndex((text: string): boolean => text.includes(site.url('/a')));
    for (let step: number = 0; step <= index; step++) {
      await orbit.window.getByTestId('address').press('ArrowDown');
    }
    await orbit.window.getByTestId('address').press('Enter');
    await expect(orbit.window.getByTestId('address')).toHaveValue(site.url('/a'));
    await expect(orbit.window.locator('[data-testid^="tab-tab-"]')).toHaveCount(2);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('pastes and goes from the address bar’s right-click menu', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await orbit.application.evaluate(({ clipboard }, text: string): void => {
      void clipboard.writeText(text);
    }, site.url('/c'));
    await orbit.window.getByTestId('address').click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'paste-and-go');
    await expect(tab(orbit, 'Page C')).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('searches one site with a search shortcut added in Settings', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Browser' }).click();
    await orbit.window.getByTestId('shortcut-keyword').locator('input').fill('t');
    await orbit.window.getByTestId('shortcut-name').locator('input').fill('Test site');
    await orbit.window.getByTestId('shortcut-url').locator('input').fill(site.url('/search?q=%s'));
    await orbit.window.getByTestId('add-shortcut').click();
    await expect(orbit.window.getByTestId('search-shortcuts')).toContainText('Test site');
    await closeSettings(orbit.window);
    await orbit.window.getByTestId('part-browser').click();
    await ui.go('t hello there');
    await expect(tab(orbit, 'Results for hello there')).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

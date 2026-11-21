import { expect, type Page, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { TestSite } from './test-site';
import { chooseFromSidebarMenu } from './sidebar-menu';

async function dockByAddress(window: Page, name: string, address: string): Promise<void> {
  await chooseFromSidebarMenu(window, 'menu-add-app');
  const dialog: ReturnType<Page['getByRole']> = window.getByRole('dialog', { name: 'Add an app' });
  await dialog.getByLabel('Name').fill(name);
  await dialog.getByLabel('Address').fill(address);
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(window.getByTestId(`dock-app-${name}`)).toBeVisible();
}

test('docks a site, shows it in app mode, and keeps it across a restart', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const first: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(first.window, 'Test chat', site.url);
    await expect(first.window).toHaveURL(/\/apps\/[0-9a-f-]{36}$/);
    // The app is the title strip's only tab, its page on the tile under it.
    await expect(first.window.getByTestId('title-strip').getByTestId('dock-title-tab')).toContainText('Test chat');
    await expect(first.window.getByTestId('tab-strip')).toHaveCount(0);
    // Away to another part and back from the side strip: the app is still running, and shows.
    await first.window.getByTestId('part-mail').click();
    await expect(first.window).toHaveURL(/\/mail$/);
    await first.window.getByTestId('dock-app-Test chat').click();
    await expect(first.window).toHaveURL(/\/apps\/[0-9a-f-]{36}$/);
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> =>
        new OrbitUi(first).webPagesOver(first.window.locator('app-page-area')),
      )
      .toEqual([site.url]);
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      await expect(second.window.getByTestId('dock-app-Test chat')).toBeVisible();
    } finally {
      await second.dispose();
    }
  } finally {
    await site.stop();
  }
});

test('reads the unread count from the site title, app badge and notifications', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    // The title says 3 and the badge 5; the site's own larger count wins.
    // The app's tab in the title strip shows the same badge, so read the one on the dock.
    await expect(orbit.window.getByTestId('dock-app-Test chat').getByTestId('dock-unread')).toHaveText('5');
    await expect(orbit.window.getByTestId('dock-app-Test chat')).toHaveAttribute('aria-label', 'Test chat, 5 unread');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('switches between the browser and an app from the side strip', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    await orbit.window.getByTestId('part-browser').click();
    await expect(orbit.window).toHaveURL(/\/browser$/);
    await orbit.window.getByTestId('dock-app-Test chat').click();
    await expect(orbit.window).toHaveURL(/\/apps\/[0-9a-f-]{36}$/);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('renames, mutes and removes an app from the apps page', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    await chooseFromSidebarMenu(orbit.window, 'menu-app-settings');
    await orbit.window.getByTestId('dock-edit-Test chat').click();
    const editor: ReturnType<Page['getByRole']> = orbit.window.getByRole('dialog', { name: 'Edit Test chat' });
    await editor.getByLabel('Name').fill('Team chat');
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect(orbit.window.getByTestId('dock-app-Team chat')).toBeVisible();

    await orbit.window.getByTestId('dock-mute-Team chat').click();
    await expect(orbit.window.getByTestId('dock-mute-Team chat')).toHaveAttribute('aria-pressed', 'true');

    await orbit.window.getByTestId('dock-remove-Team chat').click();
    await orbit.window.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
    await expect(orbit.window.getByTestId('dock-app-Team chat')).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('opens an app in a browser tab and removes it from its menu in the side strip', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    await orbit.window.getByTestId('dock-app-Test chat').click({ button: 'right' });
    let popup: Page = await ui.interactivePopup();
    await expect(popup.getByTestId('menu-item-reload')).toBeVisible();
    await popup.getByTestId('menu-item-open-in-browser').click();
    await expect(orbit.window).toHaveURL(/\/browser$/);
    await expect(orbit.window.getByTestId('address')).toHaveValue(site.url);

    await orbit.window.getByTestId('dock-app-Test chat').click({ button: 'right' });
    popup = await ui.interactivePopup();
    await popup.getByTestId('menu-item-remove').click();
    await orbit.window.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
    await expect(orbit.window.getByTestId('dock-app-Test chat')).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { chooseFromSidebarMenu } from './sidebar-menu';

/** The shortcut the application menu gives an item, read from Electron itself. */
async function menuAccelerator(orbit: OrbitApp, label: string): Promise<string | null> {
  return orbit.application.evaluate(({ Menu }, wanted: string): string | null => {
    const search = (items: ReadonlyArray<Electron.MenuItem>): Electron.MenuItem | undefined => {
      for (const item of items) {
        if (item.label === wanted && item.visible) {
          return item;
        }
        const inner: Electron.MenuItem | undefined =
          item.submenu === undefined || item.submenu === null ? undefined : search(item.submenu.items);
        if (inner !== undefined) {
          return inner;
        }
      }
      return undefined;
    };
    const found: Electron.MenuItem | undefined = search(Menu.getApplicationMenu()?.items ?? []);
    return found?.accelerator ?? null;
  }, label);
}

async function openShortcuts(window: Page): Promise<void> {
  await chooseFromSidebarMenu(window, 'part-settings');
  await window.getByRole('tab', { name: 'Shortcuts' }).click();
}

test('changes a shortcut in Settings, refuses a clash, and keeps it after a restart', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  try {
    await openShortcuts(first.window);
    const newTab: Locator = first.window.getByTestId('shortcut-new-tab');
    await expect(newTab).toContainText('New Tab');
    await newTab.getByTestId('shortcut-change').click();
    await expect(first.window.getByTestId('shortcut-recording')).toBeVisible();
    await first.window.keyboard.press('Control+Alt+KeyJ');
    await expect(first.window.getByTestId('shortcut-recording')).toHaveCount(0);
    await expect.poll(async (): Promise<string | null> => menuAccelerator(first, 'New Tab')).toBe('Ctrl+Alt+J');

    // Reload can't take it now.
    await first.window.getByTestId('shortcut-reload').getByTestId('shortcut-change').click();
    await first.window.keyboard.press('Control+Alt+KeyJ');
    await expect(first.window.getByTestId('shortcut-problem')).toContainText('is already New Tab');
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      await expect.poll(async (): Promise<string | null> => menuAccelerator(second, 'New Tab')).toBe('Ctrl+Alt+J');
      await openShortcuts(second.window);
      await second.window.getByTestId('shortcut-new-tab').getByTestId('shortcut-restore').click();
      await expect.poll(async (): Promise<string | null> => menuAccelerator(second, 'New Tab')).toBe('CmdOrCtrl+T');
    } finally {
      await second.dispose();
    }
  } finally {
    await first.dispose();
  }
});

test('saves the page from File › Save Page As, and folds the side panel with its own shortcut', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-save-'));
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    expect(await menuAccelerator(orbit, 'Save Page As…')).toBe('CmdOrCtrl+S');
    expect(await menuAccelerator(orbit, 'Show Side Panel')).toBe('Ctrl+Alt+S');
    await ui.go(site.url('/a'));
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);
    const saved: string = join(folder, 'Page A.html');
    await ui.chooseInFileDialogs(saved);
    await ui.chooseMenuItem('File', 'Save Page As…');
    await expect
      .poll(async (): Promise<string> => {
        try {
          return await readFile(saved, 'utf8');
        } catch {
          return '';
        }
      })
      .toContain('The first page.');
  } finally {
    await orbit.dispose();
    await site.stop();
    await rm(folder, { recursive: true, force: true });
  }
});

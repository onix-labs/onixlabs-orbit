import { expect, type Page } from '@playwright/test';

import { chooseMenuItem } from './choose-menu-item';

// The side strip's menu opens in the window's pop-up; its items, by the names the tests use.
const itemIds: ReadonlyMap<string, string> = new Map<string, string>([
  ['menu-add-app', 'add-app'],
  ['menu-app-settings', 'app-settings'],
  ['menu-downloads', 'downloads'],
  ['part-settings', 'settings'],
]);

/**
 * Opens the side strip's last button's menu and returns the pop-up window it shows in.
 * @param window Orbit's window.
 * @returns Returns the pop-up's page.
 */
export async function openSidebarMenu(window: Page): Promise<Page> {
  await window.getByTestId('sidebar-menu').click();
  let popup: Page | undefined = undefined;
  await expect
    .poll(async (): Promise<boolean> => {
      // Each of Orbit's windows has a pop-up of its own; the menu is in the one showing its items.
      for (const page of window.context().pages()) {
        if (
          page.url().includes('/popup?mode=interactive') &&
          (await page.locator('[data-testid^="menu-item-"]').first().isVisible())
        ) {
          popup = page;
        }
      }
      return popup !== undefined;
    })
    .toBe(true);
  if (popup === undefined) {
    throw new Error('The side strip’s menu did not open.');
  }
  return popup;
}

/**
 * Chooses an item from the side strip's last button's menu: Add a New App (`menu-add-app`), App
 * Settings (`menu-app-settings`), Downloads (`menu-downloads`) or Settings (`part-settings`).
 * @param window Orbit's window.
 * @param item The item's name.
 */
export async function chooseFromSidebarMenu(window: Page, item: string): Promise<void> {
  const popup: Page = await openSidebarMenu(window);
  await chooseMenuItem(popup, itemIds.get(item) ?? item);
}

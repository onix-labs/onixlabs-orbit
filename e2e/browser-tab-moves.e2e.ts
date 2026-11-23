import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

function tabsOf(window: Page): Locator {
  return window.locator('[data-testid^="tab-tab-"]');
}

/** The pop-up window (of whichever Orbit window) showing a menu item whose id starts so. */
async function popupShowing(orbit: OrbitApp, itemPrefix: string): Promise<Page> {
  const selector: string = `[data-testid^="menu-item-${itemPrefix}"]`;
  let found: Page | undefined = undefined;
  await expect
    .poll(async (): Promise<boolean> => {
      for (const window of orbit.application.windows()) {
        if (window.url().includes('/popup') && (await window.locator(selector).count()) > 0) {
          found = window;
          return true;
        }
      }
      return false;
    })
    .toBe(true);
  if (found === undefined) {
    throw new Error(`No pop-up shows ${itemPrefix}.`);
  }
  return found;
}

async function chooseInAnyPopup(orbit: OrbitApp, itemPrefix: string): Promise<void> {
  const popup: Page = await popupShowing(orbit, itemPrefix);
  await popup.locator(`[data-testid^="menu-item-${itemPrefix}"]`).first().dispatchEvent('click');
}

test('moves a tab to another window with its page still running, and back', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/login'));
    await expect(tabsOf(orbit.window).filter({ hasText: 'Sign in' })).toHaveCount(1);
    await orbit.window.getByTestId('new-tab').click();
    await ui.go(site.url('/a'));
    await expect(tabsOf(orbit.window)).toHaveCount(2);

    // What the page holds: text typed into its form, and a value its script keeps.
    const page: Page = await ui.webPage('/login');
    await page.locator('#email').fill('typed before the move');
    await page.evaluate((): void => {
      Reflect.set(window, 'orbitMarker', 42);
    });

    await tabsOf(orbit.window).filter({ hasText: 'Sign in' }).click({ button: 'right' });
    await chooseInAnyPopup(orbit, 'move-to-new-window');
    await expect.poll((): number => ui.orbitWindows().length).toBe(2);
    await expect(tabsOf(orbit.window)).toHaveCount(1);
    const second: Page | undefined = ui.orbitWindows().find((window: Page): boolean => window !== orbit.window);
    if (second === undefined) {
      throw new Error('No second window.');
    }
    await expect(tabsOf(second).filter({ hasText: 'Sign in' })).toHaveCount(1);
    // The same page, never reloaded.
    await expect(page.locator('#email')).toHaveValue('typed before the move');
    expect(await page.evaluate((): unknown => Reflect.get(window, 'orbitMarker'))).toBe(42);

    // Back to the first window: the second, left with no tabs, closes.
    await tabsOf(second).filter({ hasText: 'Sign in' }).click({ button: 'right' });
    await chooseInAnyPopup(orbit, 'move-to-window:');
    await expect.poll((): number => ui.orbitWindows().length).toBe(1);
    await expect(tabsOf(orbit.window)).toHaveCount(2);
    await expect(page.locator('#email')).toHaveValue('typed before the move');
    expect(await page.evaluate((): unknown => Reflect.get(window, 'orbitMarker'))).toBe(42);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('never moves a private window’s tab into an ordinary window', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await ui.chooseMenuItem('File', 'New Private Window');
    await expect.poll((): number => ui.orbitWindows().length).toBe(2);
    const privateWindow: Page | undefined = ui.orbitWindows().find((window: Page): boolean => window !== orbit.window);
    if (privateWindow === undefined) {
      throw new Error('No private window.');
    }
    await expect(privateWindow.getByTestId('private-badge')).toBeVisible();
    await tabsOf(privateWindow).first().click({ button: 'right' });
    // Its menu offers no ordinary window to move to.
    const menu: Page = await popupShowing(orbit, 'reload');
    await expect(menu.locator('[data-testid^="menu-item-move-to-window:"]')).toHaveCount(0);
    await menu.locator('[data-testid="menu-item-reload"]').dispatchEvent('click');
    await expect(tabsOf(orbit.window)).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

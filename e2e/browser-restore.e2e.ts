import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

function tab(orbit: OrbitApp, title: string): Locator {
  return orbit.window.locator('[data-testid^="tab-tab-"]').filter({ hasText: title });
}

test('a restored tab still goes back, and tabs closed before a restart reopen', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const first: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(first);
  try {
    await ui.go(site.url('/a'));
    await expect(tab(first, 'Page A')).toHaveCount(1);
    await ui.go(site.url('/b'));
    await expect(tab(first, 'Page B')).toHaveCount(1);
    await first.window.getByTestId('new-tab').click();
    await ui.go(site.url('/c'));
    await expect(tab(first, 'Page C')).toHaveCount(1);
    await ui.chooseMenuItem('File', 'Close Tab');
    await expect(tab(first, 'Page C')).toHaveCount(0);
    // The session is written a moment after each change.
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 1500);
    });
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    const again: OrbitUi = new OrbitUi(second);
    try {
      await expect(tab(second, 'Page B')).toHaveCount(1);
      await again.chooseMenuItem('History', 'Back');
      await expect(tab(second, 'Page A')).toHaveCount(1);
      await again.chooseMenuItem('File', 'Reopen Closed Tab');
      await expect(tab(second, 'Page C')).toHaveCount(1);
    } finally {
      await second.dispose();
    }
  } finally {
    await site.stop();
  }
});

test('reopens a closed window from the History menu', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
    await ui.chooseMenuItem('File', 'New Window');
    const isOtherWindow: (page: Page) => boolean = (page: Page): boolean =>
      page !== orbit.window && page.url().includes('/browser') && !page.url().includes('popup');
    await expect.poll((): boolean => orbit.application.windows().some(isOtherWindow)).toBe(true);
    const other: Page | undefined = orbit.application.windows().find(isOtherWindow);
    if (other === undefined) {
      throw new Error('No second window.');
    }
    await other.waitForSelector('[data-testid="address"]');
    const address: Locator = other.getByTestId('address');
    await address.click();
    await address.fill(site.url('/b'));
    await address.press('Enter');
    await expect(other.locator('[data-testid^="tab-tab-"]').filter({ hasText: 'Page B' })).toHaveCount(1);
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 1500);
    });
    await other.close();
    await expect.poll((): boolean => orbit.application.windows().some(isOtherWindow)).toBe(false);

    await ui.chooseMenuItem('History', 'Reopen Closed Window');
    await expect.poll((): boolean => orbit.application.windows().some(isOtherWindow)).toBe(true);
    const reopened: Page | undefined = orbit.application.windows().find(isOtherWindow);
    await expect(
      reopened?.locator('[data-testid^="tab-tab-"]').filter({ hasText: 'Page B' }) ?? tab(orbit, 'never'),
    ).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('finds a tab in another window by its title, and shows it there; never a private window’s', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
    const windowsBefore: ReadonlyArray<Page> = orbit.application.windows();
    await ui.chooseMenuItem('File', 'New Private Window');
    const isNew: (page: Page) => boolean = (page: Page): boolean =>
      !windowsBefore.includes(page) && page.url().includes('private=1');
    await expect.poll((): boolean => orbit.application.windows().some(isNew)).toBe(true);
    const privateWindow: Page | undefined = orbit.application.windows().find(isNew);
    if (privateWindow === undefined) {
      throw new Error('No private window.');
    }
    await privateWindow.waitForSelector('[data-testid="address"]');
    const address: Locator = privateWindow.getByTestId('address');
    await address.click();
    await address.fill(site.url('/c'));
    await address.press('Enter');
    await expect(privateWindow.locator('[data-testid^="tab-tab-"]').filter({ hasText: 'Page C' })).toHaveCount(1);

    // From the ordinary window: its own tabs, never the private window's.
    await orbit.window.bringToFront();
    await orbit.window.getByTestId('new-tab').click();
    await ui.go(site.url('/b'));
    await expect(tab(orbit, 'Page B')).toHaveCount(1);
    await ui.chooseMenuItem('Tab', 'Search Tabs…');
    const field: Locator = orbit.window.getByTestId('tab-search-input');
    await field.fill('page');
    await expect(orbit.window.getByTestId('tab-search')).toContainText('Page A');
    await expect(orbit.window.getByTestId('tab-search')).not.toContainText('Page C');
    await field.fill('page a');
    await field.press('Enter');
    await expect(orbit.window.getByTestId('tab-search')).toHaveCount(0);
    await expect(orbit.window.getByTestId('address')).toHaveValue(site.url('/a'));
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('blocks a pop-up a page opens without a click, and opens it once the site is allowed', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/popup-unasked'));
    const notice: Page = await ui.passivePopup();
    await expect(notice.getByText('Pop-up blocked')).toBeVisible();
    await expect(orbit.window.locator('[data-testid^="tab-tab-"]')).toHaveCount(1);
    await notice.getByTestId('notice-allow').dispatchEvent('click');
    await expect(tab(orbit, 'Page B')).toHaveCount(1);
    // Allowed from now on: the next one opens straight away.
    await tab(orbit, 'Pushy').locator('button.tab__select').click();
    await ui.chooseMenuItem('View', 'Reload');
    await expect(tab(orbit, 'Page B')).toHaveCount(2);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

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

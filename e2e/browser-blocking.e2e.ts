import { expect, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { chooseMenuItem } from './choose-menu-item';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

/** Loads the ads page until the blocker (whose lists load just after start-up) has a say. */
async function openAds(ui: OrbitUi, site: BrowserSite, expected: string): Promise<Page> {
  let page: Page | undefined = undefined;
  await expect
    .poll(
      async (): Promise<string> => {
        await ui.go(site.url(`/ads?${String(Date.now())}`));
        page = await ui.webPage('/ads?');
        await expect(page.locator('#result')).not.toHaveText('waiting');
        return (await page.locator('#result').textContent()) ?? '';
      },
      { timeout: 20_000, intervals: [500, 1000, 2000] },
    )
    .toBe(expected);
  if (page === undefined) {
    throw new Error('The ads page never opened.');
  }
  return page;
}

test('blocks a known ad and counts it on the shield; turning it off for the site lasts', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const first: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(first);
  try {
    await openAds(ui, site, 'blocked');
    await expect(first.window.getByTestId('shield-count')).toHaveText('1');

    await first.window.getByTestId('shield').click();
    const popup: Page = await ui.interactivePopup();
    await expect(popup.getByText('1 ad or tracker blocked on this page')).toBeVisible();
    await chooseMenuItem(popup, 'toggle-blocking');
    const page: Page = await ui.webPage('/ads?');
    await expect(page.locator('#result')).toHaveText('loaded');
    await expect(first.window.getByTestId('shield-count')).toHaveCount(0);
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      // Still off for the site after a restart, so the picture loads even once the lists are in.
      await new Promise<void>((resolve: () => void): void => {
        setTimeout(resolve, 3000);
      });
      await openAds(new OrbitUi(second), site, 'loaded');
    } finally {
      await second.dispose();
    }
  } finally {
    await site.stop();
  }
});

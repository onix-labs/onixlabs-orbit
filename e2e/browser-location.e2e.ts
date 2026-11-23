import { expect, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { pressDialogButton } from './press-dialog-button';

test('gives a page the location once its site is allowed, and a clear refusal when blocked', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  // The container has no location service, so the Mac's is stood in for by a fixed place.
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { ORBIT_FAKE_LOCATION: '51.5,-0.12' });
  const ui: OrbitUi = new OrbitUi(orbit);
  const port: string = new URL(site.origin).port;
  try {
    await ui.go(site.url('/where'));
    let page: Page = await ui.webPage('/where');
    await page.locator('#find').click();
    const ask: Page = await ui.interactivePopup();
    await expect(ask.getByText('wants to')).toBeVisible();
    await expect(page.locator('#result')).toHaveText('asking');
    await pressDialogButton(ask, 'allow');
    // The first time, Orbit says macOS will ask too.
    await expect((await ui.passivePopup()).getByText('macOS will ask once')).toBeVisible();
    await expect(page.locator('#result')).toHaveText('51.5,-0.12');

    // Another site, blocked: the page hears a refusal, not silence.
    await ui.go(`http://localhost:${port}/where`);
    page = await ui.webPage(`localhost:${port}/where`);
    await page.locator('#find').click();
    await pressDialogButton(await ui.interactivePopup(), 'block');
    await expect(page.locator('#result')).toHaveText('refused 1');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('refuses the location cleanly, saying why, where there is no location service', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/where'));
    const page: Page = await ui.webPage('/where');
    await page.locator('#find').click();
    await pressDialogButton(await ui.interactivePopup(), 'allow');
    await expect(page.locator('#result')).toHaveText('refused 1');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

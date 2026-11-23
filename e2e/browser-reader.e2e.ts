import { expect, type Locator, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

test('shows an article in reader view, as text, in the size the user picks', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    // A short page isn't offered reader view.
    await ui.go(site.url('/a'));
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 1500);
    });
    await expect(orbit.window.getByTestId('reader-toggle')).toHaveCount(0);

    await ui.go(site.url('/article'));
    const toggle: Locator = orbit.window.getByTestId('reader-toggle');
    await expect(toggle).toBeVisible();
    await toggle.click();
    const reader: Locator = orbit.window.getByTestId('reader-view');
    await expect(reader.locator('h1')).toHaveText('Comets, explained');
    await expect(reader).toContainText('Where they come from');
    await expect(reader).toContainText('<script>window.readerHacked = true</script> is how this article writes code.');
    await expect(reader).not.toContainText('Subscribe');
    await expect(reader).not.toContainText('Copyright');
    expect(await orbit.window.evaluate((): unknown => Reflect.get(window, 'readerHacked'))).toBeUndefined();
    await expect(reader.locator('script, img, a, iframe')).toHaveCount(0);

    // The size picked is kept for next time.
    await orbit.window.getByTestId('reader-larger').click();
    await expect(orbit.window.locator('.reader--size-4')).toHaveCount(1);
    await orbit.window.getByTestId('reader-close').click();
    await expect(reader).toHaveCount(0);
    await toggle.click();
    await expect(orbit.window.locator('.reader--size-4')).toHaveCount(1);

    // Going to another page puts the page back.
    await ui.go(site.url('/b'));
    await expect(ui.tabs.filter({ hasText: 'Page B' })).toHaveCount(1);
    await expect(reader).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

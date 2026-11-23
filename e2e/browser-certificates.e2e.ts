import { expect, type Locator, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

test('shows an untrusted certificate, and carries on past it for this session only', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.startSecure();
  const first: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(first);
  try {
    await ui.go(site.url('/a'));
    const errorPage: Locator = first.window.getByTestId('error-page');
    await expect(errorPage).toContainText('This connection isn’t private');
    await first.window.getByTestId('error-show-certificate').click();
    await expect(first.window.getByTestId('error-certificate')).toContainText('orbit-test-site');
    await expect(first.window.getByTestId('error-certificate')).toContainText('sha256/');
    await first.window.getByTestId('error-proceed').click();
    await expect(errorPage).toHaveCount(0);
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);

    // The same certificate on the same site is trusted from now on, until Orbit quits.
    await ui.go(site.url('/b'));
    await expect(ui.tabs.filter({ hasText: 'Page B' })).toHaveCount(1);
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      await new OrbitUi(second).go(site.url('/c'));
      await expect(second.window.getByTestId('error-page')).toContainText('This connection isn’t private');
    } finally {
      await second.dispose();
    }
  } finally {
    await site.stop();
  }
});

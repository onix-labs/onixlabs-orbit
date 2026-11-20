import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

import { expect, type Locator, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { DownloadServer } from './download-server';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

// Pausing, resuming, cancelling and retrying a download from the title strip's popover, over a web
// page, as a person does while browsing.

test('pauses, resumes, cancels and retries a download from the title strip’s popover', async (): Promise<void> => {
  test.setTimeout(90_000);
  const size: number = 2 * 1024 * 1024;
  const server: DownloadServer = await DownloadServer.start(size, 256 * 1024);
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    // A web page showing first, so the popover has to show over it.
    await ui.go(site.url('/a'));
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);
    await ui.go(server.url('slow.zip'));
    await expect(orbit.window.getByTestId('downloads-button')).toHaveAttribute('aria-label', /in progress/);

    await orbit.window.getByTestId('downloads-button').click();
    const popover: Locator = orbit.window.getByTestId('downloads-popover');
    await expect(popover).toBeVisible();
    await expect.poll(async (): Promise<ReadonlyArray<string>> => ui.webPagesOver(popover)).toEqual([]);
    const row: Locator = popover.locator('app-download-row');
    await expect(row).toHaveAttribute('data-state', 'progressing');

    await row.getByTestId('download-pause').click();
    await expect(row).toHaveAttribute('data-state', 'paused');
    await expect(row.getByTestId('download-status')).toContainText('Paused');
    await row.getByTestId('download-resume').click();
    await expect(row).toHaveAttribute('data-state', 'progressing');

    await row.getByTestId('download-cancel').click();
    await expect(row).toHaveAttribute('data-state', 'cancelled');
    await row.getByTestId('download-retry').click();
    await expect(popover.locator('app-download-row[data-state="completed"]')).toHaveCount(1, { timeout: 30_000 });
    // Under its own name, with nothing left over from the cancelled try.
    expect(await readdir(join(orbit.dataFolder, 'Downloads'))).toEqual(['slow.zip']);
    await expect(popover.locator('app-download-row')).toHaveCount(1);
    const file: number = (await stat(join(orbit.dataFolder, 'Downloads', 'slow.zip'))).size;
    expect(file).toBe(size);

    // Escape closes the popover, and the page comes back.
    await orbit.window.keyboard.press('Escape');
    await expect(popover).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await server.close();
    await site.stop();
  }
});

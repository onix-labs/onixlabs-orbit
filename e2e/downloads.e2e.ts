import { stat } from 'node:fs/promises';
import { join } from 'node:path';

import { expect, type Page, test } from '@playwright/test';

import { DownloadServer } from './download-server';
import { OrbitApp } from './orbit-app';

async function startDownload(window: Page, url: string): Promise<void> {
  const address: ReturnType<Page['getByTestId']> = window.getByTestId('address');
  await address.click();
  await address.fill(url);
  await address.press('Enter');
}

async function openDownloadsPage(window: Page): Promise<void> {
  await window.getByTestId('downloads-button').click();
  await window.getByTestId('downloads-show-all').click();
  await expect(window).toHaveURL(/\/downloads$/);
}

test('opens the downloads page from the title strip, with its settings', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await expect(orbit.window.getByTestId('downloads-button')).toHaveAttribute('aria-label', 'Downloads');
    await openDownloadsPage(orbit.window);
    await expect(orbit.window.getByText('No downloads')).toBeVisible();
    await expect(orbit.window.getByTestId('download-folder')).toContainText(join(orbit.dataFolder, 'Downloads'));
    await expect(orbit.window.getByTestId('open-safe-files').locator('input')).not.toBeChecked();
  } finally {
    await orbit.dispose();
  }
});

test('downloads a file and keeps it in the history across a restart', async (): Promise<void> => {
  const server: DownloadServer = await DownloadServer.start(256 * 1024, 4 * 1024 * 1024);
  const first: OrbitApp = await OrbitApp.launch();
  try {
    await startDownload(first.window, server.url('small.bin'));
    await openDownloadsPage(first.window);
    await expect(first.window.locator('app-download-row[data-state="completed"]')).toHaveCount(1, {
      timeout: 15_000,
    });
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      await openDownloadsPage(second.window);
      await expect(second.window.getByText('small.bin')).toBeVisible();
    } finally {
      await second.dispose();
    }
  } finally {
    await server.close();
  }
});

test('carries a large download on after quitting', async (): Promise<void> => {
  test.setTimeout(120_000);
  const size: number = 8 * 1024 * 1024;
  const server: DownloadServer = await DownloadServer.start(size, 1024 * 1024);
  const first: OrbitApp = await OrbitApp.launch();
  try {
    await startDownload(first.window, server.url('large.bin'));
    await expect(first.window.getByTestId('downloads-button')).toHaveAttribute('aria-label', /in progress/);
    // Long enough for some of it to arrive and be written to the history.
    await first.window.waitForTimeout(3000);
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      await expect(second.window.getByText("didn't finish last time")).toBeVisible();
      await second.window.getByRole('button', { name: 'Resume' }).click();
      await openDownloadsPage(second.window);
      await expect(second.window.locator('app-download-row[data-state="completed"]')).toHaveCount(1, {
        timeout: 60_000,
      });
      expect(server.offsets.at(-1)).toBeGreaterThan(0);
      const file: number = (await stat(join(first.dataFolder, 'Downloads', 'large.bin'))).size;
      expect(file).toBe(size);
    } finally {
      await second.dispose();
    }
  } finally {
    await server.close();
  }
});

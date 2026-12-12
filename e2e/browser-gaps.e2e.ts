import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { chooseMenuItem } from './choose-menu-item';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

test('loops and mutes a sound from the page menu', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/sound'));
    const page: Page = await ui.webPage('/sound');
    const sound: Locator = page.locator('#sound');
    await expect
      .poll(async (): Promise<number> => sound.evaluate((audio: HTMLAudioElement) => audio.readyState))
      .toBeGreaterThan(0);

    await sound.click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'loop-media');
    await expect.poll(async (): Promise<boolean> => sound.evaluate((audio: HTMLAudioElement) => audio.loop)).toBe(true);

    await sound.click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'mute-media');
    await expect
      .poll(async (): Promise<boolean> => sound.evaluate((audio: HTMLAudioElement) => audio.muted))
      .toBe(true);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('saves a page as a PDF from its menu, and shows the pages visited most on a new tab', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-save-'));
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    for (const [path, heading] of [
      ['/a', 'Page A'],
      ['/b', 'Page B'],
      ['/a', 'Page A'],
    ] as const) {
      await ui.go(site.url(path));
      await expect((await ui.webPage(path)).locator('h1')).toHaveText(heading);
    }
    const page: Page = await ui.webPage('/a');

    const pdf: string = join(folder, 'Page A.pdf');
    await ui.chooseInFileDialogs(pdf);
    await page.mouse.click(200, 200, { button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'save-pdf');
    await expect
      .poll(async (): Promise<string> => {
        try {
          return (await readFile(pdf)).subarray(0, 4).toString('latin1');
        } catch {
          return '';
        }
      })
      .toBe('%PDF');

    await orbit.window.getByTestId('new-tab').click();
    await expect(orbit.window.getByTestId('top-sites')).toContainText('Page A');
    await expect(orbit.window.getByTestId('top-sites')).toContainText('Page B');
  } finally {
    await orbit.dispose();
    await site.stop();
    await rm(folder, { recursive: true, force: true });
  }
});

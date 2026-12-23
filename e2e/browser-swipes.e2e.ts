import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { chooseMenuItem } from './choose-menu-item';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

// A two-finger swipe arrives as a run of small wheel events.
async function swipe(page: Page, deltaX: number): Promise<void> {
  for (let step: number = 0; step < 20; step += 1) {
    await page.mouse.wheel(deltaX, 0);
  }
}

test('goes back and forward with a two-finger swipe, unless the page scrolls that way', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect((await ui.webPage('/a')).locator('h1')).toHaveText('Page A');
    await ui.go(site.url('/wide'));
    const page: Page = await ui.webPage('/wide');
    await expect(page.locator('h1')).toHaveText('Wide');

    // Over a strip that is scrolled along, the swipe scrolls it back and the page stays.
    const strip: Locator = page.locator('#strip');
    await strip.evaluate((element: HTMLElement): void => {
      element.scrollLeft = 2000;
    });
    await strip.hover();
    await swipe(page, -40);
    await expect
      .poll(async (): Promise<number> => strip.evaluate((element: HTMLElement): number => element.scrollLeft))
      .toBeLessThan(2000);
    expect(page.url()).toContain('/wide');

    await page.waitForTimeout(400);
    await page.locator('h1').hover();
    await swipe(page, -40);
    await expect(page).toHaveURL(/\/a$/);

    // The swipe's glide has to end before another counts.
    await page.waitForTimeout(1200);
    await expect(page).toHaveURL(/\/a$/);
    await page.locator('h1').hover();
    await swipe(page, 40);
    await expect(page).toHaveURL(/\/wide$/);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('shows a frame’s source, not the page’s, from the page menu', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/framed-login'));
    const page: Page = await ui.webPage('/framed-login');
    await page.frameLocator('iframe').locator('h1').click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'view-frame-source');
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> => ui.webAddresses())
      .toContain(`view-source:${site.url('/login')}`);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('opens a page file dropped on the tab strip, and says so when a file can’t open', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-drop-'));
  await Promise.all([
    writeFile(join(folder, 'dropped.html'), '<!doctype html><title>Dropped</title><h1>Dropped page</h1>'),
    writeFile(join(folder, 'notes.txt'), 'not a page'),
  ]);
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    // A file input gives real files, with their paths, which a drop made in the page then carries.
    const drop: (path: string) => Promise<void> = async (path: string): Promise<void> => {
      await orbit.window.evaluate((): void => {
        const chooser: HTMLInputElement = document.createElement('input');
        chooser.type = 'file';
        chooser.id = 'drop-source';
        document.body.append(chooser);
      });
      await orbit.window.locator('#drop-source').setInputFiles(path);
      await orbit.window.evaluate((): void => {
        const chooser: Element | null = document.querySelector('#drop-source');
        const data: DataTransfer = new DataTransfer();
        if (chooser instanceof HTMLInputElement) {
          for (const file of chooser.files ?? []) {
            data.items.add(file);
          }
        }
        chooser?.remove();
        document
          .querySelector('[data-testid="tab-strip"]')
          ?.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }));
      });
    };
    await drop(join(folder, 'dropped.html'));
    await expect((await ui.webPage('dropped.html')).locator('h1')).toHaveText('Dropped page');

    await drop(join(folder, 'notes.txt'));
    await expect((await ui.passivePopup()).getByText('A tab can open web page files only')).toBeVisible();
    expect((await ui.webAddresses()).some((url: string): boolean => url.includes('notes.txt'))).toBe(false);
  } finally {
    await orbit.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});

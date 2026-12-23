import { stat } from 'node:fs/promises';
import { join } from 'node:path';

import { expect, type Page, test } from '@playwright/test';
import type { BrowserWindow, Rectangle, View, WebContents, WebContentsView, WebFrameMain } from 'electron';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { closeSettings } from './settings-window';
import { chooseFromSidebarMenu } from './sidebar-menu';

/** Where the page whose address contains `part` is drawn, and the size of its window's content. */
async function placement(
  orbit: OrbitApp,
  part: string,
): Promise<{ readonly page: Rectangle | undefined; readonly width: number; readonly height: number }> {
  return orbit.application.evaluate(({ BrowserWindow: windows, WebContentsView: Views }, wanted: string) => {
    for (const window of windows.getAllWindows() as Array<BrowserWindow>) {
      const view: View | undefined = window.contentView.children.find(
        (child: View): boolean =>
          child instanceof Views && (child as WebContentsView).webContents.getURL().includes(wanted),
      );
      if (view !== undefined) {
        const [width = 0, height = 0] = window.getContentSize();
        return { page: view.getBounds(), width, height };
      }
    }
    return { page: undefined, width: 0, height: 0 };
  }, part);
}

/** The addresses of every frame in the page whose address contains `part`. */
async function framesOf(orbit: OrbitApp, part: string): Promise<ReadonlyArray<string>> {
  return orbit.application.evaluate(({ webContents }, wanted: string): ReadonlyArray<string> => {
    const page: WebContents | undefined = webContents
      .getAllWebContents()
      .find((contents: WebContents): boolean => contents.getURL().includes(wanted));
    return page?.mainFrame.framesInSubtree.map((frame: WebFrameMain): string => frame.url) ?? [];
  }, part);
}

async function downloaded(orbit: OrbitApp): Promise<boolean> {
  try {
    return (await stat(join(orbit.dataFolder, 'Downloads', 'doc.pdf'))).size > 0;
  } catch {
    return false;
  }
}

test('a video’s full-screen button fills the whole window, and Esc brings everything back', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/fullscreen'));
    const page: Page = await ui.webPage('/fullscreen');
    await expect(page.locator('h1')).toHaveText('Full screen');
    const before: Rectangle | undefined = (await placement(orbit, '/fullscreen')).page;
    expect(before?.x).toBeGreaterThan(0);

    await page.locator('#go').click();
    await expect(page.locator('#state')).toHaveText('full');
    await expect
      .poll(async (): Promise<boolean> => {
        const now = await placement(orbit, '/fullscreen');
        return now.page?.x === 0 && now.page.y === 0 && now.page.width === now.width && now.page.height === now.height;
      })
      .toBe(true);
    await expect((await ui.passivePopup()).getByText('Press Esc to leave full screen')).toBeVisible();

    // A real key press, as the keyboard sends it (Playwright's own goes straight to the page).
    await orbit.application.evaluate(({ webContents }, wanted: string): void => {
      const contents: WebContents | undefined = webContents
        .getAllWebContents()
        .find((candidate: WebContents): boolean => candidate.getURL().includes(wanted));
      contents?.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
      contents?.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
    }, '/fullscreen');
    await expect(page.locator('#state')).toHaveText('normal');
    await expect
      .poll(async (): Promise<Rectangle | undefined> => (await placement(orbit, '/fullscreen')).page)
      .toEqual(before);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('opens a PDF in its tab, or downloads it when chosen in Settings', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/doc.pdf'));
    // Chromium's PDF viewer draws it, in its own extension frame inside the tab's page.
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> => framesOf(orbit, '/doc.pdf'))
      .toContainEqual(expect.stringMatching(/^chrome-extension:\/\/mhjfbmdgcfjbbpaeojofohoefgiehjai\//));
    expect(await downloaded(orbit)).toBe(false);
    await expect(orbit.window.getByTestId('error-page')).toHaveCount(0);

    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Downloads' }).click();
    await orbit.window.getByTestId('pdf-handling').locator('select').selectOption('download');
    await closeSettings(orbit.window);
    await orbit.window.getByTestId('part-browser').click();
    await ui.go(site.url('/doc.pdf?again'));
    await expect
      .poll(
        async (): Promise<boolean> => {
          try {
            return (await stat(join(orbit.dataFolder, 'Downloads', 'doc.pdf'))).size > 0;
          } catch {
            return false;
          }
        },
        { timeout: 15_000 },
      )
      .toBe(true);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('a video can pop out into a floating window', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/picture-in-picture'));
    const page: Page = await ui.webPage('/picture-in-picture');
    await page.locator('#pop').click();
    await expect(page.locator('#result')).not.toHaveText('waiting');
    expect(await page.locator('#result').textContent()).toBe('popped out true');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

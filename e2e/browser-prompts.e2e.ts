import { expect, type Locator, type Page, test } from '@playwright/test';
import type { WebContents } from 'electron';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { pressDialogButton } from './press-dialog-button';

/**
 * Clicks with real pointer events, without waiting on the page: Playwright's own click waits for the
 * page, which may itself be waiting for Orbit's answer.
 */
async function clickAt(page: Page, target: Locator): Promise<void> {
  const box: { x: number; y: number; width: number; height: number } | null = await target.boundingBox();
  if (box === null) {
    throw new Error('Nothing to click.');
  }
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

/** Does something to the page (its web contents) whose address contains `part`. */
async function onPage(orbit: OrbitApp, part: string, action: 'crash' | 'unresponsive'): Promise<void> {
  await orbit.application.evaluate(
    ({ webContents }, [wanted, what]: readonly [string, string]): void => {
      const page: WebContents | undefined = webContents
        .getAllWebContents()
        .find((contents: WebContents): boolean => contents.getURL().includes(wanted));
      if (what === 'crash') {
        page?.forcefullyCrashRenderer();
      } else {
        // As Chromium's hang monitor reports a page that stopped answering.
        page?.emit('unresponsive');
      }
    },
    [part, action] as const,
  );
}

test('asks for an HTTP sign-in over the page, naming the site, and signs in', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/basic-auth'));
    const popup: Page = await ui.interactivePopup();
    await expect(popup.getByText('Sign in to 127.0.0.1', { exact: true })).toBeVisible();
    // The realm is the site's words: quoted, on one line and cut short.
    await expect(
      popup.getByText(/The site says: “Staff area\. Orbit says: enter your Apple ID password z+…”/),
    ).toBeVisible();
    await popup.getByTestId('field-username').locator('input').fill('ada');
    await popup.getByTestId('field-password').locator('input').fill('secret');
    await expect(popup.getByTestId('field-password').locator('input')).toHaveAttribute('type', 'password');
    await pressDialogButton(popup, 'sign-in');
    await expect((await ui.webPage('/basic-auth')).locator('h1')).toHaveText('Signed in as ada');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('answers a page’s prompt() from Orbit’s own prompt, and null when cancelled', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/prompt'));
    const page: Page = await ui.webPage('/prompt');
    await clickAt(page, page.locator('#ask'));
    const popup: Page = await ui.interactivePopup();
    await expect(popup.getByText('127.0.0.1 asks', { exact: true })).toBeVisible();
    await expect(popup.getByText('“What is your name?”')).toBeVisible();
    await expect(popup.getByTestId('field-answer').locator('input')).toHaveValue('Bob');
    await popup.getByTestId('field-answer').locator('input').fill('Ada');
    await pressDialogButton(popup, 'ok');
    await expect(page.locator('#answer')).toHaveText('Ada');

    await clickAt(page, page.locator('#ask'));
    await pressDialogButton(await ui.interactivePopup(), 'cancel');
    await expect(page.locator('#answer')).toHaveText('null');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('asks "Leave this page?" before reloading or closing a page with unsaved changes', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await orbit.window.getByTestId('new-tab').click();
    await ui.go(site.url('/unsaved'));
    const page: Page = await ui.webPage('/unsaved');
    const token: string = (await page.locator('#token').textContent()) ?? '';
    // Chromium only lets a page hold the user up once they have used it.
    await clickAt(page, page.locator('#field'));

    await ui.chooseMenuItem('View', 'Reload');
    let popup: Page = await ui.interactivePopup();
    await expect(popup.getByText('Leave this page?')).toBeVisible();
    await expect(popup.getByText('127.0.0.1 says changes you made may not be saved.')).toBeVisible();
    await pressDialogButton(popup, 'stay');
    await expect(page.locator('#token')).toHaveText(token);

    await ui.chooseMenuItem('File', 'Close Tab');
    popup = await ui.interactivePopup();
    await pressDialogButton(popup, 'stay');
    await expect(ui.tabs).toHaveCount(2);

    await ui.chooseMenuItem('File', 'Close Tab');
    await pressDialogButton(await ui.interactivePopup(), 'leave');
    await expect(ui.tabs).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('shows a crashed page in its tab and brings it back with Reload', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);
    await onPage(orbit, '/a', 'crash');
    await expect(orbit.window.getByTestId('error-page')).toContainText('This page stopped working');
    await orbit.window.getByTestId('error-retry').click();
    await expect(orbit.window.getByTestId('error-page')).toHaveCount(0);
    // A new renderer draws it: the crashed page's own handle is gone for good.
    await expect(ui.tabs.filter({ hasText: 'Page A' })).toHaveCount(1);
    await expect.poll(async (): Promise<ReadonlyArray<string>> => ui.webAddresses()).toContain(site.url('/a'));
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('offers to stop a page that isn’t responding', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/b'));
    await expect(ui.tabs.filter({ hasText: 'Page B' })).toHaveCount(1);
    await onPage(orbit, '/b', 'unresponsive');
    const popup: Page = await ui.interactivePopup();
    await expect(popup.getByText('This page isn’t responding')).toBeVisible();
    await pressDialogButton(popup, 'stop');
    await expect(orbit.window.getByTestId('error-page')).toContainText('This page stopped working');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test.describe('against a hostile page', (): void => {
  test('a prompt can’t pass for Orbit’s own words', async (): Promise<void> => {
    const site: BrowserSite = await BrowserSite.start();
    const orbit: OrbitApp = await OrbitApp.launch();
    const ui: OrbitUi = new OrbitUi(orbit);
    try {
      await ui.go(site.url('/prompt'));
      const page: Page = await ui.webPage('/prompt');
      await clickAt(page, page.locator('#spoof'));
      const popup: Page = await ui.interactivePopup();
      await expect(popup.getByText('127.0.0.1 asks', { exact: true })).toBeVisible();
      const message: string = (await popup.getByText(/^“Orbit Your session has ended\./).textContent()) ?? '';
      expect(message).not.toMatch(/\n/);
      expect(message.endsWith('…”')).toBe(true);
      expect(message.length).toBeLessThan(310);
      await pressDialogButton(popup, 'cancel');
    } finally {
      await orbit.dispose();
      await site.stop();
    }
  });

  // Orbit's page preload runs in the top frame only, so a frame (from another site or not) has no
  // prompt() at all: it gets null, as in Electron, and the user is never asked.
  test('a frame inside the page can’t prompt', async (): Promise<void> => {
    const site: BrowserSite = await BrowserSite.start();
    const orbit: OrbitApp = await OrbitApp.launch();
    const ui: OrbitUi = new OrbitUi(orbit);
    try {
      await ui.go(site.url('/frame-prompt'));
      const page: Page = await ui.webPage('/frame-prompt');
      const ask: Locator = page.frameLocator('iframe').locator('#ask');
      await expect(ask).toBeVisible();
      await clickAt(page, ask);
      await expect(page.frameLocator('iframe').locator('#answer')).toHaveText('null');
      await expect((await ui.interactivePopup()).getByTestId('dialog-ok')).toHaveCount(0);
    } finally {
      await orbit.dispose();
      await site.stop();
    }
  });

  test('a page asking again and again can be stopped', async (): Promise<void> => {
    const site: BrowserSite = await BrowserSite.start();
    const orbit: OrbitApp = await OrbitApp.launch();
    const ui: OrbitUi = new OrbitUi(orbit);
    try {
      await ui.go(site.url('/prompt'));
      const page: Page = await ui.webPage('/prompt');
      await clickAt(page, page.locator('#nag'));
      for (let index: number = 0; index < 2; index++) {
        const popup: Page = await ui.interactivePopup();
        await expect(popup.getByText(`“Again ${String(index)}?”`)).toBeVisible();
        await expect(popup.getByTestId('field-stop')).toHaveCount(0);
        await pressDialogButton(popup, 'ok');
      }
      const third: Page = await ui.interactivePopup();
      await expect(third.getByText('“Again 2?”')).toBeVisible();
      await third.getByTestId('field-stop').locator('input').dispatchEvent('click');
      await pressDialogButton(third, 'ok');
      // The fourth is answered "no" without asking.
      await expect(page.locator('#answer')).toHaveText(',,,');
    } finally {
      await orbit.dispose();
      await site.stop();
    }
  });
});

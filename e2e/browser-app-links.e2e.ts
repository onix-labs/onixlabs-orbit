import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { pressDialogButton } from './press-dialog-button';

/**
 * Stands in for the computer's other apps: `orbit-test:` links belong to "Test App", nothing else
 * has an app, and links handed to the system are kept rather than opened, so a test can see them.
 */
async function fakeOtherApps(orbit: OrbitApp): Promise<void> {
  await orbit.application.evaluate(({ app, shell }): void => {
    const opened: Array<string> = [];
    Reflect.set(globalThis, 'orbitOpenedLinks', opened);
    app.getApplicationNameForProtocol = (url: string): string => (url.startsWith('orbit-test:') ? 'Test App' : '');
    shell.openExternal = async (url: string): Promise<void> => {
      opened.push(url);
      await Promise.resolve();
    };
  });
}

async function openedLinks(orbit: OrbitApp): Promise<ReadonlyArray<string>> {
  return orbit.application.evaluate((): ReadonlyArray<string> => {
    const opened: unknown = Reflect.get(globalThis, 'orbitOpenedLinks');
    return Array.isArray(opened) ? opened.filter((url: unknown): url is string => typeof url === 'string') : [];
  });
}

/** The interactive pop-up's "Open" button, wherever the pop-up window is. */
async function openButtons(ui: OrbitUi): Promise<Locator> {
  const popup: Page = await ui.interactivePopup();
  return popup.getByTestId('dialog-open');
}

/**
 * Clicks a link as a person would, with real pointer events, without waiting for a navigation:
 * Playwright's own click waits for the one a link starts, and these links never navigate.
 */
async function clickLink(page: Page, selector: string): Promise<void> {
  const box: { x: number; y: number; width: number; height: number } | null = await page
    .locator(selector)
    .boundingBox();
  if (box === null) {
    throw new Error(`${selector} is not on the page.`);
  }
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function pause(ms: number): Promise<void> {
  await new Promise<void>((resolve: () => void): void => {
    setTimeout(resolve, ms);
  });
}

test('opens a mailto link in a web page as a new message, filled in', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/app-links'));
    await clickLink(await ui.webPage('/app-links'), '#mail');
    await expect(orbit.window).toHaveURL(/\/mail/);
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await expect(dialog.getByLabel('Subject')).toHaveValue('Hello Ada');
    await expect(dialog.getByTestId('mail-editor')).toContainText('See you soon');
    // A page can't hide a recipient in a blind copy: its one address is the only one in any field.
    await expect(dialog.getByTestId('address-chip')).toHaveCount(1);
    await expect(dialog.getByTestId('address-chip')).toContainText('ada@example.com');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('asks before opening another app’s link, and remembers "always" for the site', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await fakeOtherApps(orbit);
    await ui.go(site.url('/app-links'));
    const page: Page = await ui.webPage('/app-links');
    await clickLink(page, '#app');
    const popup: Page = await ui.interactivePopup();
    await expect(popup.getByText('Open Test App?')).toBeVisible();
    await expect(popup.getByText(/127\.0\.0\.1 wants to open this link in Test App/)).toBeVisible();
    // A dispatched click, as the pop-up's own controls take (see press-dialog-button.ts).
    await popup.getByTestId('field-always').locator('input').dispatchEvent('click');
    await expect(popup.getByTestId('field-always').locator('input')).toBeChecked();
    await pressDialogButton(popup, 'open');
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> => openedLinks(orbit))
      .toEqual(['orbit-test://join?meeting=1']);

    // Allowed always: the next click opens without asking. (The page is loaded again first: after a
    // stopped navigation Playwright waits for a document that never comes.)
    await ui.go(site.url('/app-links?again'));
    await clickLink(await ui.webPage('/app-links?again'), '#app');
    await expect.poll(async (): Promise<number> => (await openedLinks(orbit)).length).toBe(2);
    await expect(await openButtons(ui)).toHaveCount(0);

    // A local file is never opened, nor asked about.
    await ui.go(site.url('/app-links?file'));
    await clickLink(await ui.webPage('/app-links?file'), '#file');
    await pause(1000);
    expect(await openedLinks(orbit)).toHaveLength(2);
    await expect(await openButtons(ui)).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('opens nothing for links a page fires without a click', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await fakeOtherApps(orbit);
    await ui.go(site.url('/app-links-unasked'));
    await expect(orbit.window.locator('[data-testid^="tab-tab-"]').filter({ hasText: 'done' })).toHaveCount(1);
    expect(await openedLinks(orbit)).toEqual([]);
    await expect(await openButtons(ui)).toHaveCount(0);
    await expect(orbit.window).toHaveURL(/\/browser/);
    await expect(orbit.window.getByTestId('compose-dialog')).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('asks once for a click, however many links the page then fires', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await fakeOtherApps(orbit);
    await ui.go(site.url('/app-links'));
    await clickLink(await ui.webPage('/app-links'), '#loop');
    const popup: Page = await ui.interactivePopup();
    await pressDialogButton(popup, 'open');
    // The page goes on firing for a second; none of the rest opens or asks.
    await pause(1500);
    expect(await openedLinks(orbit)).toEqual(['orbit-test://loop/0']);
    await expect(await openButtons(ui)).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

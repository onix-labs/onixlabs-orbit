import { expect, type Locator, type Page, test } from '@playwright/test';
import type { BrowserWindow, Rectangle, WebContents } from 'electron';

import { BrowserSite } from './browser-site';
import { chooseMenuItem } from './choose-menu-item';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { pressDialogButton } from './press-dialog-button';
import { popupShadowInset } from '../src/shared/popups/popup-shadow-inset';

/**
 * Waits for the interactive pop-up window (menus and dialogs) to show something, and answers with
 * its page. Pop-ups are real windows over Orbit's window, on Orbit's `/popup` route.
 */
async function interactivePopup(orbit: OrbitApp): Promise<Page> {
  await expect
    .poll((): boolean =>
      orbit.application.windows().some((page: Page): boolean => page.url().includes('/popup?mode=interactive')),
    )
    .toBe(true);
  const popup: Page | undefined = orbit.application
    .windows()
    .find((page: Page): boolean => page.url().includes('/popup?mode=interactive'));
  if (popup === undefined) {
    throw new Error('No interactive pop-up window.');
  }
  return popup;
}

async function chooseFromBrowserMenu(orbit: OrbitApp, item: string): Promise<void> {
  await orbit.window.getByTestId('browser-menu').click();
  const popup: Page = await interactivePopup(orbit);
  await chooseMenuItem(popup, item);
}

function tabs(orbit: OrbitApp): Locator {
  return orbit.window.locator('[data-testid^="tab-tab-"]');
}

test('puts the tabs in the title strip', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await expect(orbit.window.getByTestId('title-strip').getByTestId('tab-strip')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('opens the browser menu over the page and opens a private window from it', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromBrowserMenu(orbit, 'new-private-window');
    await expect
      .poll((): boolean => orbit.application.windows().some((page: Page): boolean => page.url().includes('private=1')))
      .toBe(true);
    const privateWindow: Page | undefined = orbit.application
      .windows()
      .find((page: Page): boolean => page.url().includes('private=1'));
    if (privateWindow === undefined) {
      throw new Error('No private window.');
    }
    await expect(privateWindow.getByTestId('private-badge')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('shows the new tab page, and history and bookmarks as Orbit’s own pages', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('new-tab').click();
    await expect(orbit.window.getByTestId('new-tab-page')).toBeVisible();
    await orbit.window.getByTestId('address').fill('orbit://history');
    await orbit.window.getByTestId('address').press('Enter');
    await expect(orbit.window.getByTestId('history-page')).toBeVisible();
    await chooseFromBrowserMenu(orbit, 'bookmarks');
    await expect(orbit.window.getByTestId('bookmarks-page')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('shows suggestions over the page as the user types', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('address').fill('orbit browser');
    await expect
      .poll((): boolean =>
        orbit.application.windows().some((page: Page): boolean => page.url().includes('/popup?mode=passive')),
      )
      .toBe(true);
    const passive: Page | undefined = orbit.application
      .windows()
      .find((page: Page): boolean => page.url().includes('/popup?mode=passive'));
    await expect(passive?.getByTestId('suggestion-0') ?? orbit.window.locator('nothing')).toContainText(
      'orbit browser',
    );
  } finally {
    await orbit.dispose();
  }
});

test('bookmarks a page with the star and lists it in the side panel', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('bookmark-star').click();
    const popup: Page = await interactivePopup(orbit);
    await pressDialogButton(popup, 'done');
    await expect(orbit.window.getByTestId('bookmark-star')).toHaveAttribute('aria-pressed', 'true');
    await orbit.window.getByTestId('side-panel-toggle').click();
    const panel: Locator = orbit.window.getByTestId('side-panel');
    // The bookmarks are one list, with no folder round them: the new bookmark is all there is.
    await expect(panel.getByText('Bookmarks Bar')).toHaveCount(0);
    await expect(panel.locator('[data-testid^="tree-"]')).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('bookmarks the page from the side panel, then renames, finds and deletes it there', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('side-panel-toggle').click();
    const panel: Locator = orbit.window.getByTestId('side-panel');
    await panel.getByTestId('side-panel-add-bookmark').click();
    await pressDialogButton(await interactivePopup(orbit), 'done');
    // The bookmark sits at the top of the list, with no folder round it.
    const added: Locator = panel.locator('[data-testid^="tree-"]').first();
    await expect(panel.locator('[data-testid^="tree-"]')).toHaveCount(1);

    await added.click({ button: 'right' });
    await chooseMenuItem(await interactivePopup(orbit), 'edit');
    await panel.getByTestId('tree-edit-title').fill('Reading list');
    await panel.getByTestId('tree-edit-title').press('Enter');
    await expect(panel.getByText('Reading list')).toBeVisible();

    await panel.getByTestId('side-panel-search').fill('reading');
    await expect(panel.getByText('No tabs match.')).toBeVisible();
    await expect(panel.locator('[data-testid^="tree-"]')).toHaveCount(1);
    await panel.getByTestId('side-panel-search').press('Escape');

    await panel.getByText('Reading list').click({ button: 'right' });
    await chooseMenuItem(await interactivePopup(orbit), 'delete');
    await expect(panel.getByText('Reading list')).toHaveCount(0);
    await expect(panel.locator('[data-testid^="tree-"]')).toHaveCount(0);
    await expect(panel.getByTestId('side-panel-no-bookmarks')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('pins a tab from its menu and keeps it first', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('new-tab').click();
    await expect(tabs(orbit)).toHaveCount(2);
    await tabs(orbit).last().click({ button: 'right' });
    const popup: Page = await interactivePopup(orbit);
    await chooseMenuItem(popup, 'pin');
    await expect(tabs(orbit).first().locator('.tab__title')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('opens the find bar from the browser menu', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromBrowserMenu(orbit, 'find');
    await expect(orbit.window.getByTestId('find-bar')).toBeVisible();
    await orbit.window.getByTestId('find-text').press('Escape');
    await expect(orbit.window.getByTestId('find-bar')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('restores the tabs after a restart', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await first.window.getByTestId('new-tab').click();
  await first.window.getByTestId('address').fill('orbit://history');
  await first.window.getByTestId('address').press('Enter');
  await expect(tabs(first)).toHaveCount(2);
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await expect(tabs(second)).toHaveCount(2);
  } finally {
    await second.dispose();
  }
});

test('locks the tabs from the browser menu', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await chooseFromBrowserMenu(orbit, 'lock-tabs');
    await expect(orbit.window.locator('[data-testid^="close-tab-"]')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

// The journeys below visit a local test site, so they need no network.

function tab(orbit: OrbitApp, title: string): Locator {
  return tabs(orbit).filter({ hasText: title });
}

test('goes to an address and searches from the address bar', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
    await expect(orbit.window.getByTestId('address')).toHaveValue(site.url('/a'));
    // Words, not an address: searched for with the search engine (DuckDuckGo until chosen).
    await ui.go('orbit comet tails');
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> => ui.webAddresses())
      .toContainEqual(expect.stringContaining('duckduckgo.com/?q=orbit%20comet%20tails'));
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('goes back, forward and reloads', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
    await ui.go(site.url('/b'));
    await expect(tab(orbit, 'Page B')).toHaveCount(1);
    await orbit.window.getByTestId('back').click();
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
    await expect(orbit.window.getByTestId('address')).toHaveValue(site.url('/a'));
    await orbit.window.getByTestId('forward').click();
    await expect(tab(orbit, 'Page B')).toHaveCount(1);
    const page: Page = await ui.webPage('/b');
    await page.evaluate((): void => {
      document.title = 'Changed by the test';
    });
    await expect(tab(orbit, 'Changed by the test')).toHaveCount(1);
    await orbit.window.getByTestId('reload').click();
    await expect(tab(orbit, 'Page B')).toHaveCount(1);
    // The menu's shortcuts do the same.
    await ui.chooseMenuItem('History', 'Back');
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('opens, switches, reorders, pins, closes and reopens tabs', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await ui.chooseMenuItem('File', 'New Tab');
    await expect(orbit.window.getByTestId('address')).toBeFocused();
    await ui.go(site.url('/b'));
    await orbit.window.getByTestId('new-tab').click();
    await ui.go(site.url('/c'));
    await expect(tabs(orbit)).toHaveCount(3);
    await expect(tabs(orbit).nth(0)).toContainText('Page A');
    await expect(tabs(orbit).nth(2)).toContainText('Page C');

    await tab(orbit, 'Page A').locator('.tab__select').click();
    await expect(orbit.window.getByTestId('address')).toHaveValue(site.url('/a'));
    await ui.chooseMenuItem('Tab', 'Next Tab');
    await expect(orbit.window.getByTestId('address')).toHaveValue(site.url('/b'));

    // Drag Page C before Page A.
    await tab(orbit, 'Page C').dragTo(tab(orbit, 'Page A'), { targetPosition: { x: 4, y: 10 } });
    await expect(tabs(orbit).nth(0)).toContainText('Page C');
    await expect(tabs(orbit).nth(1)).toContainText('Page A');

    await tab(orbit, 'Page B').click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'pin');
    await expect(tabs(orbit).first().locator('.tab__title')).toHaveCount(0);
    await expect(tabs(orbit).first().locator('.tab__select')).toHaveAttribute('aria-label', 'Page B');

    await tab(orbit, 'Page A').locator('[data-testid^="close-"]').click();
    await expect(tabs(orbit)).toHaveCount(2);
    await ui.chooseMenuItem('File', 'Reopen Closed Tab');
    await expect(tabs(orbit)).toHaveCount(3);
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('bookmarks a page with the star, in the side panel and the bookmarks page', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
    await orbit.window.getByTestId('bookmark-star').click();
    await pressDialogButton(await ui.interactivePopup(), 'done');
    await expect(orbit.window.getByTestId('bookmark-star')).toHaveAttribute('aria-pressed', 'true');
    await ui.chooseMenuItem('Bookmarks', 'Show All Bookmarks');
    await expect(orbit.window.getByTestId('bookmarks-page')).toContainText('Page A');
    await expect(orbit.window.getByTestId('bookmarks-page')).toContainText(site.url('/a'));
    // A bookmark in the side panel opens its page.
    await orbit.window.getByTestId('side-panel-toggle').click();
    const panel: Locator = orbit.window.getByTestId('side-panel');
    // The tab list also shows a "Page A"; this is the bookmark's entry.
    await panel.locator('[data-testid^="tree-"]').filter({ hasText: 'Page A' }).click();
    await expect(orbit.window.getByTestId('address')).toHaveValue(site.url('/a'));
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('lists visited pages on the history page, and clears them', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
    await ui.go(site.url('/b'));
    await expect(tab(orbit, 'Page B')).toHaveCount(1);
    await ui.chooseMenuItem('History', 'Show All History');
    const history: Locator = orbit.window.getByTestId('history-page');
    await expect(history).toContainText('Page A');
    await expect(history).toContainText('Page B');
    await history.getByTestId('clear-history').click();
    await orbit.window.getByTestId('confirm-ok').click();
    await expect(history).not.toContainText('Page A');
    await expect(history).not.toContainText('Page B');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('opens a private window that is marked private and leaves no history', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.chooseMenuItem('File', 'New Private Window');
    const privateWindow: Page = await expect
      .poll((): boolean => ui.orbitWindows().some((page: Page): boolean => page.url().includes('private=1')))
      .toBe(true)
      .then(
        (): Page => ui.orbitWindows().find((page: Page): boolean => page.url().includes('private=1')) ?? orbit.window,
      );
    await expect(privateWindow.getByTestId('private-badge')).toBeVisible();
    const address: Locator = privateWindow.getByTestId('address');
    await address.click();
    await address.fill(site.url('/c'));
    await address.press('Enter');
    await expect(privateWindow.locator('[data-testid^="tab-tab-"]').filter({ hasText: 'Page C' })).toHaveCount(1);
    await privateWindow.close();

    await ui.go(site.url('/a'));
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
    await ui.chooseMenuItem('History', 'Show All History');
    await expect(orbit.window.getByTestId('history-page')).toContainText('Page A');
    await expect(orbit.window.getByTestId('history-page')).not.toContainText('Page C');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('finds text in a page and shows how many matches there are', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/find'));
    await expect(tab(orbit, 'Find me')).toHaveCount(1);
    await ui.chooseMenuItem('Edit', 'Find…');
    await expect(orbit.window.getByTestId('find-text')).toBeFocused();
    await orbit.window.getByTestId('find-text').fill('comet');
    await expect(orbit.window.getByTestId('find-count')).toHaveText(/1\s*(of|\/)\s*3/);
    await orbit.window.getByTestId('find-text').press('Enter');
    await expect(orbit.window.getByTestId('find-count')).toHaveText(/2\s*(of|\/)\s*3/);
    await orbit.window.getByTestId('find-text').press('Enter');
    await expect(orbit.window.getByTestId('find-count')).toHaveText(/3\s*(of|\/)\s*3/);
    // Shift-Enter goes back the way it came.
    await orbit.window.getByTestId('find-text').press('Shift+Enter');
    await expect(orbit.window.getByTestId('find-count')).toHaveText(/2\s*(of|\/)\s*3/);
    await orbit.window.getByTestId('find-text').fill('nebula');
    await expect(orbit.window.getByTestId('find-count')).toHaveText(/0|No/);
    // New text starts a fresh search, from its first match.
    await orbit.window.getByTestId('find-text').fill('comet');
    await expect(orbit.window.getByTestId('find-count')).toHaveText(/1\s*(of|\/)\s*3/);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('shows an icon a page gives inline in its tab', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/icon'));
    await expect(tab(orbit, 'Inline icon').locator('img.tab__favicon')).toHaveAttribute(
      'src',
      /^data:image\/png;base64,/,
    );
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('zooms per site and keeps the zoom across a restart', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const first: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(first);
  const zoomOf: (orbit: OrbitApp, part: string) => Promise<number> = async (
    orbit: OrbitApp,
    part: string,
  ): Promise<number> =>
    orbit.application.evaluate(
      ({ webContents }, wanted: string): number =>
        webContents
          .getAllWebContents()
          .find((contents: WebContents): boolean => contents.getURL().includes(wanted))
          ?.getZoomFactor() ?? -1,
      part,
    );
  try {
    await ui.go(site.url('/a'));
    await expect(tab(first, 'Page A')).toHaveCount(1);
    await ui.chooseMenuItem('View', 'Zoom In');
    await ui.chooseMenuItem('View', 'Zoom In');
    await expect.poll(async (): Promise<number> => zoomOf(first, '/a')).toBeGreaterThan(1.1);
    const zoomed: number = await zoomOf(first, '/a');
    // Another page on the same site keeps the zoom; another site does not.
    await ui.go(site.url('/b'));
    await expect(tab(first, 'Page B')).toHaveCount(1);
    await expect.poll(async (): Promise<number> => zoomOf(first, '/b')).toBe(zoomed);
    await ui.go(site.url('/c').replace('127.0.0.1', 'localhost'));
    await expect(tab(first, 'Page C')).toHaveCount(1);
    await expect.poll(async (): Promise<number> => zoomOf(first, 'localhost')).toBe(1);
    await ui.chooseMenuItem('View', 'Zoom Out');
    await expect.poll(async (): Promise<number> => zoomOf(first, 'localhost')).toBeLessThan(1);
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      await new OrbitUi(second).go(site.url('/a'));
      await expect(tab(second, 'Page A')).toHaveCount(1);
      await expect.poll(async (): Promise<number> => zoomOf(second, '/a')).toBe(zoomed);
    } finally {
      await second.dispose();
    }
  } finally {
    await site.stop();
  }
});

test('opens a target=_blank link in a new tab', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/links'));
    await expect(tab(orbit, 'Links')).toHaveCount(1);
    await (await ui.webPage('/links')).locator('#blank').click();
    await expect(tabs(orbit)).toHaveCount(2);
    await expect(tab(orbit, 'Page B')).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('opens a window.open pop-up as a sign-in window under an address strip', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/links'));
    await expect(tab(orbit, 'Links')).toHaveCount(1);
    await (await ui.webPage('/links')).locator('#sign-in').click();
    const strip: Page = await expect
      .poll((): boolean =>
        orbit.application.windows().some((page: Page): boolean => page.url().includes('sign-in-window')),
      )
      .toBe(true)
      .then(
        (): Page =>
          orbit.application.windows().find((page: Page): boolean => page.url().includes('sign-in-window')) ??
          orbit.window,
      );
    await expect(strip.getByTestId('sign-in-strip')).toBeVisible();
    await expect(strip.getByTestId('sign-in-origin')).toContainText('127.0.0.1');
    const signIn: Page = await ui.webPage('/sign-in');
    await expect(signIn.locator('h1')).toHaveText('Sign in');
    // The pop-up keeps its opener, so the site can finish signing in.
    expect(await signIn.evaluate((): boolean => window.opener !== null)).toBe(true);
    await expect(tabs(orbit)).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('brings web pages back after a restart', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const first: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(first);
  try {
    await ui.go(site.url('/a'));
    await first.window.getByTestId('new-tab').click();
    await ui.go(site.url('/b'));
    await expect(tab(first, 'Page B')).toHaveCount(1);
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      await expect(tabs(second)).toHaveCount(2);
      await expect(tab(second, 'Page A')).toHaveCount(1);
      await expect(tab(second, 'Page B')).toHaveCount(1);
      await expect(second.window.getByTestId('address')).toHaveValue(site.url('/b'));
    } finally {
      await second.dispose();
    }
  } finally {
    await site.stop();
  }
});

test('shows the page’s right-click menu over the page, inside the window', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    await expect(tab(orbit, 'Page A')).toHaveCount(1);
    const page: Page = await ui.webPage('/a');
    await page.locator('h1').click({ button: 'right' });
    const popup: Page = await ui.interactivePopup();
    await expect(popup.locator('[data-testid^="menu-item-"]').first()).toBeVisible();
    const placement: ReadonlyArray<number> = await orbit.application.evaluate(({ BrowserWindow }): Array<number> => {
      const all: Array<BrowserWindow> = BrowserWindow.getAllWindows();
      const popupWindow: BrowserWindow | undefined = all.find((window: BrowserWindow): boolean =>
        window.webContents.getURL().includes('/popup?mode=interactive'),
      );
      const main: BrowserWindow | undefined = all.find(
        (window: BrowserWindow): boolean => window.getParentWindow() === null,
      );
      if (popupWindow === undefined || main === undefined) {
        return [];
      }
      const inner: Rectangle = popupWindow.getBounds();
      const outer: Rectangle = main.getBounds();
      return [
        popupWindow.isVisible() ? 1 : 0,
        inner.x - outer.x,
        inner.y - outer.y,
        outer.x + outer.width - (inner.x + inner.width),
        outer.y + outer.height - (inner.y + inner.height),
        inner.width,
        inner.height,
      ];
    });
    expect(placement[0], 'the menu is showing').toBe(1);
    for (const gap of placement.slice(1, 5)) {
      expect(gap, `the menu is inside the window: ${placement.join(', ')}`).toBeGreaterThanOrEqual(0);
    }
    expect(placement[5]).toBeGreaterThan(50);
    expect(placement[6]).toBeGreaterThan(50);
    await popup.keyboard.press('Escape');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('opens a link in a private window, edits a field and shows the source from the page’s menu', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/links'));
    const links: Page = await ui.webPage('/links');
    await links.locator('#blank').click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'open-link-in-private-window');
    await expect
      .poll((): boolean => orbit.application.windows().some((page: Page): boolean => page.url().includes('private=1')))
      .toBe(true);
    await expect.poll(async (): Promise<ReadonlyArray<string>> => ui.webAddresses()).toContain(site.url('/b'));

    await orbit.window.bringToFront();
    await ui.go(site.url('/form'));
    const form: Page = await ui.webPage('/form');
    await form.locator('#field').click({ button: 'right' });
    const popup: Page = await ui.interactivePopup();
    await expect(popup.getByTestId('menu-item-paste-and-match-style')).toBeVisible();
    await chooseMenuItem(popup, 'select-all');
    await expect
      .poll(async (): Promise<string> =>
        form.evaluate((): string => {
          const field: HTMLInputElement | null = document.querySelector('#field');
          return field === null ? '' : field.value.slice(field.selectionStart ?? 0, field.selectionEnd ?? 0);
        }),
      )
      .toBe('hello there');

    await form.locator('h1').click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'view-source');
    await expect(tab(orbit, 'view-source')).toHaveCount(1);
    const sourceUrl: string = `view-source:${site.url('/form')}`;
    await expect.poll(async (): Promise<ReadonlyArray<string>> => ui.webAddresses()).toContain(sourceUrl);
    // Playwright does not attach to source views, so the text is read through Electron.
    const shown: string = await orbit.application.evaluate(async ({ webContents }, url: string): Promise<string> => {
      const view: WebContents | undefined = webContents
        .getAllWebContents()
        .find((contents: WebContents): boolean => contents.getURL() === url);
      const text: unknown = await view?.executeJavaScript('document.body.innerText');
      return typeof text === 'string' ? text : '';
    }, sourceUrl);
    expect(shown).toContain('<input id="field"');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('moves a tab to a new window and closes the tabs to its right from its menu', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    for (const path of ['/b', '/c', '/find']) {
      await orbit.window.getByTestId('new-tab').click();
      await ui.go(site.url(path));
    }
    await expect(tabs(orbit)).toHaveCount(4);

    await tab(orbit, 'Page B').click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'close-to-right');
    await expect(tabs(orbit)).toHaveCount(2);
    await expect(tab(orbit, 'Page C')).toHaveCount(0);

    await tab(orbit, 'Page B').click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'move-to-new-window');
    await expect(tabs(orbit)).toHaveCount(1);
    await expect.poll((): number => ui.orbitWindows().length).toBe(2);
    const moved: Page | undefined = ui.orbitWindows().find((page: Page): boolean => page !== orbit.window);
    if (moved === undefined) {
      throw new Error('No new window.');
    }
    await expect(moved.locator('[data-testid^="tab-tab-"]').filter({ hasText: 'Page B' })).toHaveCount(1);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('asks which screen to share, and shares nothing until the user chooses', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  // The container's virtual display can't be captured, so Orbit offers a made-up screen.
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { ORBIT_FAKE_SCREENS: '1' });
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/share'));
    const page: Page = await ui.webPage('/share');
    await page.locator('#share').click();
    let popup: Page = await ui.interactivePopup();
    await expect(popup.getByText('wants to share your screen')).toBeVisible();
    await expect(page.locator('#result')).toHaveText('waiting');
    await pressDialogButton(popup, 'cancel');
    await expect(page.locator('#result')).toHaveText(/^refused/);

    await page.locator('#share').click();
    popup = await ui.interactivePopup();
    await expect(popup.getByTestId('field-source')).toBeVisible();
    await pressDialogButton(popup, 'share');
    // Given the permission, Chromium tries to capture the made-up screen, which fails differently.
    await expect(page.locator('#result')).not.toHaveText('waiting');
    await expect(page.locator('#result')).not.toHaveText('refused NotAllowedError');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('lists every tab from the chevron, switches to one and closes another there', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    for (const path of ['/b', '/c']) {
      await orbit.window.getByTestId('new-tab').click();
      await ui.go(site.url(path));
    }
    await expect(tabs(orbit)).toHaveCount(3);
    // The list shows the titles as they are when it opens, so wait for the last page's.
    await expect(tab(orbit, 'Page C')).toHaveCount(1);

    await orbit.window.getByTestId('all-tabs').click();
    let popup: Page = await ui.interactivePopup();
    const items: Locator = popup.locator('[data-testid^="menu-item-show:"]');
    await expect(items).toHaveText(['Page A', 'Page B', 'Page C']);
    await expect(items.nth(2)).toHaveAttribute('aria-checked', 'true');
    await popup.locator('[data-testid^="menu-action-close:"]').nth(1).click();
    // The list comes back without the closed tab, to close another or switch.
    await expect(items).toHaveText(['Page A', 'Page C']);
    await expect(tabs(orbit)).toHaveCount(2);
    await items.nth(0).click();
    await expect(orbit.window.getByTestId('address')).toHaveValue(site.url('/a'));

    await orbit.window.getByTestId('all-tabs').click();
    popup = await ui.interactivePopup();
    await expect(popup.locator('[data-testid^="menu-item-show:"]')).toHaveCount(2);
    await popup.keyboard.press('Escape');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('keeps a page’s own drag areas from turning into window drag areas, as browsers do', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/drag-bars'));
    const page: Page = await ui.webPage('/drag-bars');
    await expect(page.locator('#press')).toBeVisible();
    // Sites built to double as desktop apps mark bars and panels as drag areas for their own
    // shells; on macOS Electron would honour that and the page would stop taking the mouse there.
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> =>
        page.evaluate((): ReadonlyArray<string> =>
          ['#bar', '#pane', '#press'].map((selector: string): string => {
            const element: Element | null = document.querySelector(selector);
            return element === null ? 'missing' : getComputedStyle(element).getPropertyValue('-webkit-app-region');
          }),
        ),
      )
      .toEqual(['no-drag', 'no-drag', 'no-drag']);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('shows a hovered link’s address over the foot of the page, and zooms the page from the menu', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/links'));
    const page: Page = await ui.webPage('/links');
    await page.locator('#blank').hover();
    const status: Page = await ui.statusPopup();
    await expect(status.getByTestId('popup-status')).toHaveText(site.url('/b'));
    // Web pages are native views, so where the pill is drawn is checked against the page's own
    // bounds: its window must sit inside the page, at its bottom-left corner.
    const placement: ReadonlyArray<number> = await orbit.application.evaluate(
      (
        { BrowserWindow, WebContentsView },
        { pageUrl, inset }: { readonly pageUrl: string; readonly inset: number },
      ): Array<number> => {
        const all: Array<BrowserWindow> = BrowserWindow.getAllWindows();
        const pill: BrowserWindow | undefined = all.find((window: BrowserWindow): boolean =>
          window.webContents.getURL().includes('/popup?mode=status'),
        );
        const main: BrowserWindow | undefined = all.find(
          (window: BrowserWindow): boolean => window.getParentWindow() === null,
        );
        let pageBox: Rectangle | undefined = undefined;
        for (const child of main?.contentView.children ?? []) {
          if (child instanceof WebContentsView && child.webContents.getURL() === pageUrl) {
            pageBox = child.getBounds();
          }
        }
        if (pill === undefined || main === undefined || pageBox === undefined) {
          return [];
        }
        const content: Rectangle = main.getContentBounds();
        const pillBox: Rectangle = pill.getBounds();
        // The pill's panel sits the shadow's margin inside its window.
        return [
          pill.isVisible() ? 1 : 0,
          pillBox.x + inset - (content.x + pageBox.x),
          content.y + pageBox.y + pageBox.height - (pillBox.y + pillBox.height - inset),
          pillBox.width - 2 * inset,
          pageBox.width,
        ];
      },
      { pageUrl: site.url('/links'), inset: popupShadowInset },
    );
    expect(placement[0], 'the pill shows').toBe(1);
    expect(placement[1], 'the pill starts just inside the page’s left edge').toBe(4);
    expect(placement[2], 'the pill ends just inside the page’s bottom edge').toBe(4);
    expect(placement[3] ?? 0, 'the pill is narrower than the page').toBeLessThan(placement[4] ?? 0);
    await status.screenshot({ path: 'test-results/shots/link-preview-pill.png' });
    await orbit.window.screenshot({ path: 'test-results/shots/link-preview-window.png' });
    await page.locator('h1').hover();
    await expect
      .poll(async (): Promise<boolean> =>
        orbit.application.evaluate(({ BrowserWindow }): boolean =>
          BrowserWindow.getAllWindows().some(
            (window: BrowserWindow): boolean =>
              window.webContents.getURL().includes('/popup?mode=status') && window.isVisible(),
          ),
        ),
      )
      .toBe(false);

    // Zooming shows in the page itself, as its pixel ratio; the address bar shows no readout.
    const ratio: () => Promise<number> = async (): Promise<number> =>
      page.evaluate((): number => window.devicePixelRatio);
    const actualSize: number = await ratio();
    await ui.chooseMenuItem('View', 'Zoom In');
    await expect.poll(ratio).toBeCloseTo(actualSize * 1.1, 2);
    await expect(orbit.window.getByTestId('zoom-reset')).toHaveCount(0);
    await ui.chooseMenuItem('View', 'Actual Size');
    await expect.poll(ratio).toBeCloseTo(actualSize, 2);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('resizes the side panel and folds its sections, and keeps both across a restart', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  try {
    await first.window.getByTestId('side-panel-toggle').click();
    const divider: Locator = first.window.getByRole('separator', { name: 'Resize the side panel' });
    await expect(divider).toHaveAttribute('aria-valuenow', '256');
    await divider.focus();
    await divider.press('ArrowRight');
    await divider.press('ArrowRight');
    await expect(divider).toHaveAttribute('aria-valuenow', '288');
    // Dragging works as the keyboard does.
    const box: Rectangle | null = await divider.boundingBox();
    if (box === null) {
      throw new Error('The divider is not on screen.');
    }
    await first.window.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await first.window.mouse.down();
    await first.window.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, { steps: 4 });
    await first.window.mouse.up();
    await expect(divider).toHaveAttribute('aria-valuenow', '328');
    await first.window.getByTestId('side-panel-bookmarks-toggle').click();
    await expect(first.window.getByTestId('side-panel-bookmarks-toggle')).toHaveAttribute('aria-expanded', 'false');
    // The layout is kept once it settles.
    await first.window.waitForTimeout(800);
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      await second.window.getByTestId('side-panel-toggle').click();
      const again: Locator = second.window.getByRole('separator', { name: 'Resize the side panel' });
      await expect(again).toHaveAttribute('aria-valuenow', '328');
      await expect(second.window.getByTestId('side-panel-bookmarks-toggle')).toHaveAttribute('aria-expanded', 'false');
      await expect(second.window.getByTestId('side-panel-tabs-toggle')).toHaveAttribute('aria-expanded', 'true');
      await again.dblclick();
      await expect(again).toHaveAttribute('aria-valuenow', '256');
    } finally {
      await second.dispose();
    }
  } catch (error: unknown) {
    await first.dispose();
    throw error;
  }
});

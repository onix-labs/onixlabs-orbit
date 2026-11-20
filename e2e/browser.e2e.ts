import { expect, type Locator, type Page, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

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
  await popup.getByTestId(`menu-item-${item}`).click();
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

test('bookmarks a page with the star and shows it on the bookmarks bar', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('bookmark-star').click();
    const popup: Page = await interactivePopup(orbit);
    await popup.getByTestId('dialog-done').click();
    await expect(orbit.window.getByTestId('bookmarks-bar').locator('[data-testid^="bookmark-"]')).toHaveCount(1);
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
    await popup.getByTestId('menu-item-pin').click();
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

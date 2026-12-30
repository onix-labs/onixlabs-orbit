import { expect, type Frame, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { chooseMenuItem } from './choose-menu-item';
import { OrbitApp } from './orbit-app';
import { pressDialogButton } from './press-dialog-button';
import { OrbitUi } from './orbit-ui';
import { TestSite } from './test-site';
import { chooseFromSidebarMenu } from './sidebar-menu';

async function dockByAddress(window: Page, name: string, address: string): Promise<void> {
  await chooseFromSidebarMenu(window, 'menu-add-app');
  const dialog: ReturnType<Page['getByRole']> = window.getByRole('dialog', { name: 'Add an app' });
  await dialog.getByLabel('Name').fill(name);
  await dialog.getByLabel('Address').fill(address);
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(window.getByTestId(`dock-app-${name}`)).toBeVisible();
}

test('docks a site, shows it in app mode, and keeps it across a restart', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const first: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(first.window, 'Test chat', site.url);
    await expect(first.window).toHaveURL(/\/apps\/[0-9a-f-]{36}$/);
    // The app is the title strip's only tab, its page on the tile under it.
    await expect(first.window.getByTestId('title-strip').getByTestId('dock-title-tab')).toContainText('Test chat');
    await expect(first.window.getByTestId('tab-strip')).toHaveCount(0);
    // Away to another part and back from the side strip: the app is still running, and shows.
    await first.window.getByTestId('part-mail').click();
    await expect(first.window).toHaveURL(/\/mail$/);
    await first.window.getByTestId('dock-app-Test chat').click();
    await expect(first.window).toHaveURL(/\/apps\/[0-9a-f-]{36}$/);
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> =>
        new OrbitUi(first).webPagesOver(first.window.locator('app-page-area')),
      )
      .toEqual([site.url]);
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
    try {
      await expect(second.window.getByTestId('dock-app-Test chat')).toBeVisible();
    } finally {
      await second.dispose();
    }
  } finally {
    await site.stop();
  }
});

test('docks a tab from its right-click menu, though another tab is shown', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.go(site.url('/a'));
    const tab: Locator = orbit.window.locator('[data-testid^="tab-tab-"]').filter({ hasText: 'Page A' });
    await expect(tab).toHaveCount(1);
    await orbit.window.getByTestId('new-tab').click();
    await ui.go(site.url('/b'));

    await tab.click({ button: 'right' });
    await chooseMenuItem(await ui.interactivePopup(), 'dock');
    const dialog: Locator = orbit.window.getByRole('dialog', { name: 'Add an app' });
    await expect(dialog.getByLabel('Name')).toHaveValue('Page A');
    await expect(dialog.getByLabel('Address')).toHaveValue(site.url('/a'));
    await dialog.getByRole('button', { name: 'Add', exact: true }).click();

    await expect(orbit.window.getByTestId('dock-app-Page A')).toBeVisible();
    await expect(orbit.window).toHaveURL(/\/apps\/[0-9a-f-]{36}$/);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('reads the unread count from the site title, app badge and notifications', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    // The title says 3 and the badge 5; the site's own larger count wins.
    await expect(orbit.window.getByTestId('dock-app-Test chat').getByTestId('dock-unread')).toHaveText('5');
    await expect(orbit.window.getByTestId('dock-app-Test chat')).toHaveAttribute('aria-label', 'Test chat, 5 unread');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('gives a docked page and the frames in it one answer about the browser and notifications', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    const page: Page = await new OrbitUi(orbit).webPage(site.url);
    const permissions: ReadonlyArray<string> = await page.evaluate(async (): Promise<ReadonlyArray<string>> => [
      Notification.permission,
      (await navigator.permissions.query({ name: 'notifications' })).state,
    ]);
    expect(permissions).toEqual(['granted', 'granted']);

    // Another site's frame, as a "verify you are human" box is.
    const elsewhere: string = site.url.replace('127.0.0.1', 'localhost');
    await page.evaluate((address: string): void => {
      const frame: HTMLIFrameElement = document.createElement('iframe');
      frame.src = address;
      document.body.append(frame);
    }, elsewhere);
    await expect.poll((): boolean => page.frame({ url: elsewhere }) !== null).toBe(true);
    const frame: Frame | null = page.frame({ url: elsewhere });
    const pageAgent: string = await page.evaluate((): string => navigator.userAgent);
    expect(pageAgent).toMatch(/ Orbit\/[\d.]+$/);
    await expect
      .poll(async (): Promise<string | undefined> => frame?.evaluate((): string => navigator.userAgent))
      .toBe(pageAgent);
    // The frame has the browser's own notifications, which would get past the dock's mute.
    expect(await frame?.evaluate((): string => Notification.permission)).toBe('denied');
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('follows the unread signal chosen for an app, and never shows a count in its tab', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    const count: ReturnType<Page['getByTestId']> = orbit.window
      .getByTestId('dock-app-Test chat')
      .getByTestId('dock-unread');
    const tab: ReturnType<Page['getByTestId']> = orbit.window.getByTestId('title-strip').getByTestId('dock-title-tab');
    await expect(count).toHaveText('5');
    await expect(tab.getByTestId('dock-unread')).toHaveCount(0);
    await expect(tab.getByTestId('dock-unread-dot')).toHaveCount(0);

    // The title says 3 and the badge 5: following the title alone shows 3.
    await tab.getByTestId('dock-edit').click();
    let editor: ReturnType<Page['getByRole']> = orbit.window.getByRole('dialog', { name: 'Edit Test chat' });
    await editor.getByLabel('Unread count from').selectOption('title');
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect(count).toHaveText('3');
    await expect(tab.getByTestId('dock-unread')).toHaveCount(0);

    await tab.getByTestId('dock-edit').click();
    editor = orbit.window.getByRole('dialog', { name: 'Edit Test chat' });
    await expect(editor.getByLabel('Unread count from')).toHaveValue('title');
    await editor.getByLabel('Unread count from').selectOption('none');
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect(count).toHaveCount(0);
    await expect(orbit.window.getByTestId('dock-app-Test chat').getByTestId('dock-unread-dot')).toHaveCount(0);
    await expect(orbit.window.getByTestId('dock-app-Test chat')).toHaveAttribute('aria-label', 'Test chat');
    await expect(tab.getByTestId('dock-unread')).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('opens a link a docked app opens in a new window as a tab, and shows the browser', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    await expect(orbit.window).toHaveURL(/\/apps\/[0-9a-f-]{36}$/);
    const app: Page = await new OrbitUi(orbit).webPage(site.url);
    await app.locator('#shared').click();

    await expect(orbit.window).toHaveURL(/\/browser$/);
    await expect(orbit.window.getByTestId('tab-strip')).toBeVisible();
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> => new OrbitUi(orbit).webAddresses())
      .toContain(`${site.url}shared`);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('asks before opening a docked app’s link that is already open in a tab', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  const shared: string = `${site.url}shared`;
  const copies: () => Promise<number> = async (): Promise<number> =>
    (await ui.webAddresses()).filter((address: string): boolean => address === shared).length;
  const clickShared: () => Promise<void> = async (): Promise<void> => {
    await orbit.window.getByTestId('dock-app-Test chat').click();
    await expect(orbit.window).toHaveURL(/\/apps\/[0-9a-f-]{36}$/);
    await (await ui.webPage(site.url)).locator('#shared').click();
  };
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    await clickShared();
    await expect(orbit.window).toHaveURL(/\/browser$/);
    await expect.poll(copies).toBe(1);

    // Open again: switching goes to the tab already showing it, and opens nothing more.
    await clickShared();
    await expect((await ui.interactivePopup()).getByText('This page is already open')).toBeVisible();
    await pressDialogButton(await ui.interactivePopup(), 'switch');
    await expect(orbit.window).toHaveURL(/\/browser$/);
    await expect.poll(copies).toBe(1);

    // And again: a new tab when asked for one.
    await clickShared();
    await pressDialogButton(await ui.interactivePopup(), 'new');
    await expect(orbit.window).toHaveURL(/\/browser$/);
    await expect.poll(copies).toBe(2);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('switches between the browser and an app from the side strip', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    await orbit.window.getByTestId('part-browser').click();
    await expect(orbit.window).toHaveURL(/\/browser$/);
    await orbit.window.getByTestId('dock-app-Test chat').click();
    await expect(orbit.window).toHaveURL(/\/apps\/[0-9a-f-]{36}$/);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('renames, mutes and removes an app from the apps page', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    await chooseFromSidebarMenu(orbit.window, 'menu-app-settings');
    await orbit.window.getByTestId('dock-edit-Test chat').click();
    const editor: ReturnType<Page['getByRole']> = orbit.window.getByRole('dialog', { name: 'Edit Test chat' });
    await editor.getByLabel('Name').fill('Team chat');
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect(orbit.window.getByTestId('dock-app-Team chat')).toBeVisible();

    await orbit.window.getByTestId('dock-mute-Team chat').click();
    await expect(orbit.window.getByTestId('dock-mute-Team chat')).toHaveAttribute('aria-pressed', 'true');

    await orbit.window.getByTestId('dock-remove-Team chat').click();
    await orbit.window.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
    await expect(orbit.window.getByTestId('dock-app-Team chat')).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('takes a chosen picture as an app’s icon, and goes back to the site’s', async (): Promise<void> => {
  // A 1×1 PNG.
  const picture: Buffer = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'Test chat', site.url);
    const icon: ReturnType<Page['locator']> = orbit.window.getByTestId('dock-app-Test chat').locator('img');
    await chooseFromSidebarMenu(orbit.window, 'menu-app-settings');

    await orbit.window.getByTestId('dock-edit-Test chat').click();
    let editor: ReturnType<Page['getByRole']> = orbit.window.getByRole('dialog', { name: 'Edit Test chat' });
    await editor
      .getByTestId('dock-editor-icon-file')
      .setInputFiles({ name: 'icon.png', mimeType: 'image/png', buffer: picture });
    await expect(editor.locator('img')).toHaveAttribute('src', /^data:image\/png;base64,/);
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect(icon).toHaveAttribute('src', /^data:image\/png;base64,/);

    // The test site offers no icon, so going back to the site's app icon leaves the app's initial.
    await orbit.window.getByTestId('dock-edit-Test chat').click();
    editor = orbit.window.getByRole('dialog', { name: 'Edit Test chat' });
    await expect(editor.getByTestId('dock-editor-icon-chosen').locator('input')).toBeChecked();
    await expect(editor.getByTestId('dock-editor-icons-none')).toBeVisible();
    await editor.getByTestId('dock-editor-icon-app-icon').click();
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect(icon).toHaveCount(0);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('shows the large icon a site’s manifest offers rather than its small favicon', async (): Promise<void> => {
  const site: TestSite = await TestSite.startWithIcons();
  // The test site's certificate is its own, so Orbit is told to take it.
  const orbit: OrbitApp = await OrbitApp.launch(undefined, {}, ['--ignore-certificate-errors']);
  try {
    await dockByAddress(orbit.window, 'Test icons', site.url);
    const icon: ReturnType<Page['locator']> = orbit.window.getByTestId('dock-app-Test icons').locator('img');
    await expect(icon).toHaveAttribute('src', /^data:image\/png;base64,/, { timeout: 20_000 });
    await expect
      .poll(async (): Promise<number> => icon.evaluate((image: HTMLImageElement): number => image.naturalWidth))
      .toBeGreaterThanOrEqual(96);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('lets the user take the site’s favicon instead of its app icon, and back', async (): Promise<void> => {
  const site: TestSite = await TestSite.startWithIcons();
  const orbit: OrbitApp = await OrbitApp.launch(undefined, {}, ['--ignore-certificate-errors']);
  try {
    await dockByAddress(orbit.window, 'Test icons', site.url);
    const icon: ReturnType<Page['locator']> = orbit.window.getByTestId('dock-app-Test icons').locator('img');
    const width: () => Promise<number> = async (): Promise<number> =>
      icon.evaluate((image: HTMLImageElement): number => image.naturalWidth);
    await expect.poll(width, { timeout: 20_000 }).toBeGreaterThanOrEqual(96);
    await chooseFromSidebarMenu(orbit.window, 'menu-app-settings');

    await orbit.window.getByTestId('dock-edit-Test icons').click();
    let editor: ReturnType<Page['getByRole']> = orbit.window.getByRole('dialog', { name: 'Edit Test icons' });
    const appIcon: ReturnType<Page['locator']> = editor.getByTestId('dock-editor-icon-app-icon');
    const favicon: ReturnType<Page['locator']> = editor.getByTestId('dock-editor-icon-favicon');
    await expect(appIcon.locator('input')).toBeChecked();
    await expect(appIcon.locator('img')).toHaveAttribute('src', /^data:image\/png;base64,/, { timeout: 20_000 });
    await expect(favicon.locator('img')).toHaveAttribute('src', /^data:image\/png;base64,/);
    expect(await favicon.locator('img').evaluate((image: HTMLImageElement): number => image.naturalWidth)).toBe(16);
    await favicon.click();
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect.poll(width, { timeout: 20_000 }).toBe(16);

    await orbit.window.getByTestId('dock-edit-Test icons').click();
    editor = orbit.window.getByRole('dialog', { name: 'Edit Test icons' });
    await expect(editor.getByTestId('dock-editor-icon-favicon').locator('input')).toBeChecked();
    await editor.getByTestId('dock-editor-icon-app-icon').click();
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect.poll(width, { timeout: 20_000 }).toBeGreaterThanOrEqual(96);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('reorders apps by dragging them in the side strip, without opening the one dragged', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'First', site.url);
    await dockByAddress(orbit.window, 'Second', site.url);
    const first: ReturnType<Page['getByTestId']> = orbit.window.getByTestId('dock-app-First');
    const second: ReturnType<Page['getByTestId']> = orbit.window.getByTestId('dock-app-Second');
    // Second, added last, is showing.
    await expect(second).toHaveClass(/dock__app--active/);
    const shown: string = orbit.window.url();
    const from: Awaited<ReturnType<typeof first.boundingBox>> = await first.boundingBox();
    const to: Awaited<ReturnType<typeof second.boundingBox>> = await second.boundingBox();
    if (from === null || to === null) {
      throw new Error('The side strip has no apps to drag.');
    }
    // As with the grip below: just after a page opens the pointer can land on the page's root, so
    // nudge it until the app itself reports being under the pointer.
    await first.evaluate((element: Element): void => {
      element.addEventListener('mousemove', (): void => element.setAttribute('data-pointer-over', ''));
    });
    await expect
      .poll(async (): Promise<boolean> => {
        await orbit.window.mouse.move(from.x + from.width / 2 + 1, from.y + from.height / 2);
        await orbit.window.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
        return first.evaluate((element: Element): boolean => element.hasAttribute('data-pointer-over'));
      })
      .toBe(true);
    await orbit.window.mouse.down();
    // The drag only starts once the pointer has moved a little, so it moves in steps.
    await orbit.window.mouse.move(from.x + from.width / 2, to.y + to.height * 0.75, { steps: 12 });
    await orbit.window.mouse.up();

    const strip: ReturnType<Page['getByTestId']> = orbit.window.getByTestId('dock-strip');
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> =>
        strip
          .locator('[data-testid^="dock-app-"]')
          .evaluateAll((links: ReadonlyArray<Element>): ReadonlyArray<string> =>
            links.map((link: Element): string => link.getAttribute('data-testid') ?? ''),
          ),
      )
      .toEqual(['dock-app-Second', 'dock-app-First']);
    expect(orbit.window.url()).toBe(shown);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('reorders apps by dragging the grip on the apps page', async (): Promise<void> => {
  const site: TestSite = await TestSite.start();
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await dockByAddress(orbit.window, 'First', site.url);
    await dockByAddress(orbit.window, 'Second', site.url);
    await chooseFromSidebarMenu(orbit.window, 'menu-app-settings');
    const grip: ReturnType<Page['getByTestId']> = orbit.window.getByTestId('dock-grip-First');
    const target: ReturnType<Page['getByTestId']> = orbit.window.getByTestId('dock-row-Second');
    const from: Awaited<ReturnType<typeof grip.boundingBox>> = await grip.boundingBox();
    const to: Awaited<ReturnType<typeof target.boundingBox>> = await target.boundingBox();
    if (from === null || to === null) {
      throw new Error('The apps page has no rows to drag.');
    }
    // Just after the page opens the pointer can land on the page's root rather than the grip, so
    // nudge it until the grip itself reports being under the pointer.
    await grip.evaluate((element: Element): void => {
      element.addEventListener('mousemove', (): void => element.setAttribute('data-pointer-over', ''));
    });
    await expect
      .poll(async (): Promise<boolean> => {
        await orbit.window.mouse.move(from.x + from.width / 2 + 1, from.y + from.height / 2);
        await orbit.window.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
        return grip.evaluate((element: Element): boolean => element.hasAttribute('data-pointer-over'));
      })
      .toBe(true);
    // The drag only starts once the pointer has moved a little, so it moves in steps.
    await orbit.window.mouse.down();
    await orbit.window.mouse.move(from.x + from.width / 2, to.y + to.height * 0.75, { steps: 12 });
    await orbit.window.mouse.up();
    await expect
      .poll(async (): Promise<ReadonlyArray<string>> =>
        orbit.window
          .locator('[data-testid^="dock-row-"]')
          .evaluateAll((rows: ReadonlyArray<Element>): ReadonlyArray<string> =>
            rows.map((row: Element): string => row.getAttribute('data-testid') ?? ''),
          ),
      )
      .toEqual(['dock-row-Second', 'dock-row-First']);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Locator, type Page, test } from '@playwright/test';

import { BrowserSite } from './browser-site';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { pressDialogButton } from './press-dialog-button';
import { closeSettings } from './settings-window';
import { chooseFromSidebarMenu } from './sidebar-menu';

/** Orbit's interactive pop-up, when it is showing saved sign-ins. */
async function savedSignIns(ui: OrbitUi): Promise<Page> {
  const popup: Page = await ui.interactivePopup();
  await expect(popup.getByText('Saved sign-ins')).toBeVisible();
  return popup;
}

/** Waits a moment, then says whether any pop-up offers saved sign-ins. */
async function offersSignIns(orbit: OrbitApp): Promise<boolean> {
  await new Promise<void>((resolve: () => void): void => {
    setTimeout(resolve, 1500);
  });
  for (const window of orbit.application.windows()) {
    if (window.url().includes('/popup') && (await window.getByText('Saved sign-ins').isVisible())) {
      return true;
    }
  }
  return false;
}

async function openBrowserSettings(window: Page): Promise<void> {
  await chooseFromSidebarMenu(window, 'part-settings');
  await window.getByRole('tab', { name: 'Browser' }).click();
}

test('saves a sign-in when asked, fills it on that site only after the user picks it', async (): Promise<void> => {
  const site: BrowserSite = await BrowserSite.start();
  const orbit: OrbitApp = await OrbitApp.launch(undefined, { ORBIT_FAKE_USER_CHECK: '1' });
  const ui: OrbitUi = new OrbitUi(orbit);
  const port: string = new URL(site.origin).port;
  try {
    await ui.go(site.url('/login'));
    let page: Page = await ui.webPage('/login');
    await page.locator('#email').fill('ada@example.com');
    await page.locator('#password').fill('correct horse');
    await page.locator('#go').click();
    await expect(ui.tabs.filter({ hasText: 'Welcome' })).toHaveCount(1);
    const ask: Page = await ui.interactivePopup();
    await expect(ask.getByText('Save password?')).toBeVisible();
    await pressDialogButton(ask, 'save');

    // Settings lists it, hidden until shown.
    await openBrowserSettings(orbit.window);
    const row: Locator = orbit.window.getByTestId(`login-http://127.0.0.1:${port}-ada@example.com`);
    await expect(row).toContainText('••••••••');
    await row.getByTestId('login-show').click();
    await expect(row).toContainText('correct horse');
    await closeSettings(orbit.window);
    await orbit.window.getByTestId('part-browser').click();

    // Back on the sign-in page: nothing is filled until the user picks the sign-in.
    await ui.go(site.url('/login'));
    page = await ui.webPage('/login');
    await page.locator('#email').click();
    const offer: Page = await savedSignIns(ui);
    await expect(page.locator('#email')).toHaveValue('');
    await expect(page.locator('#password')).toHaveValue('');
    await offer.locator('[data-testid^="menu-item-"]', { hasText: 'ada@example.com' }).dispatchEvent('click');
    await expect(page.locator('#email')).toHaveValue('ada@example.com');
    await expect(page.locator('#password')).toHaveValue('correct horse');
    // The hidden form gets nothing.
    await expect(page.locator('#trap-password')).toHaveValue('');
    expect(
      await page.evaluate((): string => typeof (window as unknown as Record<string, unknown>)['ipcRenderer']),
    ).toBe('undefined');

    // Another origin for the same machine (a look-alike, as far as Orbit is concerned) gets nothing.
    await ui.go(`http://localhost:${port}/login`);
    page = await ui.webPage(`localhost:${port}/login`);
    await page.locator('#email').click();
    expect(await offersSignIns(orbit)).toBe(false);

    // Nor does the same site's form inside a frame.
    await ui.go(site.url('/framed-login'));
    page = await ui.webPage('/framed-login');
    await page.frameLocator('iframe').locator('#email').click();
    expect(await offersSignIns(orbit)).toBe(false);
  } finally {
    await orbit.dispose();
    await site.stop();
  }
});

test('imports a passwords file from another browser', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-passwords-'));
  const file: string = join(folder, 'Chrome Passwords.csv');
  await writeFile(
    file,
    'name,url,username,password,note\n' +
      'shop,https://shop.example/login,ada,one,\n' +
      'news,https://news.example/,bob,two,\n' +
      'app,android://abc@com.example/,carl,three,\n',
  );
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await openBrowserSettings(orbit.window);
    await ui.chooseInFileDialogs(file);
    await orbit.window.getByTestId('import-passwords').click();
    await expect(orbit.window.getByTestId('passwords-message')).toContainText('Imported 2 passwords');
    await expect(orbit.window.getByTestId('passwords')).toContainText('shop.example');
    await expect(orbit.window.getByTestId('passwords')).toContainText('bob');
  } finally {
    await orbit.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});

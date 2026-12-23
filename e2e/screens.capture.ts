import { expect, type Locator, type Page, test } from '@playwright/test';

import { fillNoteBody } from './note-body';
import { OrbitApp } from './orbit-app';
import { closeSettings } from './settings-window';
import { TestSite } from './test-site';
import { chooseFromSidebarMenu } from './sidebar-menu';

// Not part of the suite (it matches *.capture.ts, not *.e2e.ts): captures every screen in light and
// dark for a visual review. Run with ORBIT_SHOTS=<folder>.
const routes: ReadonlyArray<string> = [
  'browser',
  'mail',
  'calendar',
  'todos',
  'notes',
  'assistant',
  'assistant/suggestions',
  'assistant/connections',
  'assistant/agents',
  'assistant/rules',
  'assistant/activity',
  'assistant/usage',
  'settings',
  'settings?section=accounts',
  'settings?section=browser',
  'settings?section=downloads',
  'settings?section=assistant',
  'settings?section=about',
  'downloads',
  'apps',
];

function fileName(route: string): string {
  return route.replace(/\?section=/, '-').replace(/\//g, '-');
}

async function go(window: Page, route: string): Promise<void> {
  await window.evaluate((path: string): void => {
    history.pushState({}, '', `/${path}`);
    dispatchEvent(new PopStateEvent('popstate'));
  }, route);
  await window.waitForTimeout(1500);
  await expect(window.locator('main')).toBeVisible();
}

for (const scheme of ['light', 'dark']) {
  test(`captures every screen in ${scheme}`, async (): Promise<void> => {
    const folder: string = process.env['ORBIT_SHOTS'] ?? 'test-results/shots';
    const site: TestSite = await TestSite.start();
    const orbit: OrbitApp = await OrbitApp.launch();
    const shot = async (name: string): Promise<void> => {
      await orbit.window.screenshot({ path: `${folder}/${scheme}-${name}.png` });
    };
    try {
      await orbit.window.setViewportSize({ width: 1440, height: 900 });
      await orbit.window.evaluate((value: string): void => {
        document.documentElement.dataset['colorScheme'] = value;
      }, scheme);
      for (const route of routes) {
        await go(orbit.window, route);
        await shot(fileName(route));
      }

      // The states the routes alone don't reach: something selected in each part, and a docked app.
      await go(orbit.window, 'mail');
      await orbit.window.getByTestId('message-row').first().click();
      await orbit.window.waitForTimeout(1000);
      await shot('mail-open');

      await go(orbit.window, 'todos');
      await orbit.window.getByTestId('list-To-dos').click();
      const quickAdd: Locator = orbit.window.getByTestId('quick-add').locator('input');
      await quickAdd.fill('Renew passport tomorrow !high');
      await quickAdd.press('Enter');
      await quickAdd.fill('Book the dentist');
      await quickAdd.press('Enter');
      await orbit.window.getByTestId('open-Renew passport').click();
      await orbit.window.waitForTimeout(500);
      await shot('todos-open');

      await go(orbit.window, 'notes');
      await orbit.window.getByTestId('new-note').click();
      await fillNoteBody(orbit.window, '# Groceries\n\n- [ ] Milk\n- [ ] Eggs');
      await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');
      await shot('notes-open');

      await go(orbit.window, 'settings?section=accounts');
      await orbit.window.getByTestId('add-icloud').click();
      await expect(orbit.window.getByTestId('icloud-dialog')).toBeVisible();
      await orbit.window.waitForTimeout(500);
      await shot('settings-accounts-icloud-dialog');
      await orbit.window.getByTestId('icloud-dialog').getByLabel('Apple Account email').fill('ada@icloud.com');
      await orbit.window.getByTestId('icloud-dialog').getByLabel('App-specific password').fill('my password');
      await orbit.window.getByTestId('icloud-connect').click();
      await orbit.window.waitForTimeout(300);
      await shot('settings-accounts-icloud-dialog-error');
      await orbit.window.keyboard.press('Escape');
      await expect(orbit.window.getByTestId('icloud-dialog')).toBeHidden();
      await closeSettings(orbit.window);

      await chooseFromSidebarMenu(orbit.window, 'menu-add-app');
      const dialog: Locator = orbit.window.getByRole('dialog', { name: 'Add an app' });
      await orbit.window.waitForTimeout(500);
      await shot('dock-add-dialog');
      await dialog.getByLabel('Name').fill('Test chat');
      await dialog.getByLabel('Address').fill(site.url);
      await dialog.getByRole('button', { name: 'Add', exact: true }).click();
      await expect(orbit.window.getByTestId('dock-app-Test chat')).toBeVisible();
      await orbit.window.waitForTimeout(2000);
      // App mode: the app is the title strip's only tab, joined to its tile.
      await shot('app-mode');
      await go(orbit.window, 'apps');
      await shot('apps-list');
      await go(orbit.window, 'browser');
      await orbit.window.getByTestId('side-panel-toggle').click();
      await orbit.window.waitForTimeout(500);
      await shot('browser-side-panel');
    } finally {
      await orbit.dispose();
      await site.stop();
    }
  });
}

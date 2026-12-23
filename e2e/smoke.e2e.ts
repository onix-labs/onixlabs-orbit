import { expect, type Page, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { closeSettings } from './settings-window';
import { chooseFromSidebarMenu } from './sidebar-menu';

const assistantPages: ReadonlyArray<string> = [
  'chat',
  'suggestions',
  'connections',
  'agents',
  'rules',
  'activity',
  'usage',
];
const settingsTabs: ReadonlyArray<string> = ['Appearance', 'Accounts', 'Browser', 'Downloads', 'Assistant', 'About'];

test('visits every part and page without an error', async (): Promise<void> => {
  test.setTimeout(90_000);
  const orbit: OrbitApp = await OrbitApp.launch();
  const window: Page = orbit.window;
  try {
    for (const part of ['browser', 'mail', 'calendar', 'todos', 'notes']) {
      await window.getByTestId(`part-${part}`).click();
      await expect(window).toHaveURL(new RegExp(`/${part}$`));
    }

    await window.getByTestId('part-assistant').click();
    for (const page of assistantPages) {
      await window.getByTestId(`ai-nav-${page}`).click();
      await expect(window).toHaveURL(page === 'chat' ? /\/assistant$/ : new RegExp(`/assistant/${page}$`));
    }

    await chooseFromSidebarMenu(window, 'part-settings');
    for (const tab of settingsTabs) {
      await window.getByRole('tab', { name: tab }).click();
      await expect(window.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
    }

    await closeSettings(window);
    await window.getByTestId('part-browser').click();
    await chooseFromSidebarMenu(window, 'menu-downloads');
    await expect(window).toHaveURL(/\/downloads$/);

    await chooseFromSidebarMenu(window, 'menu-app-settings');
    await expect(window).toHaveURL(/\/apps$/);

    // The component catalog has no link; it is for building Orbit.
    await window.goto('app://orbit/catalog');
    await expect(window.locator('app-catalog-page')).toBeVisible();
    await window.goto('app://orbit/browser');
    await expect(window.getByTestId('side-strip')).toBeVisible();

    // Let anything slow to fail (a late request, a lazy chunk) have its say.
    await window.waitForTimeout(1000);
    expect(orbit.problems.seen).toEqual([]);
  } finally {
    await orbit.dispose();
  }
});

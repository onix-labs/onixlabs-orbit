import { expect, type Locator, test } from '@playwright/test';

import { fillNoteBody } from './note-body';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { chooseFromSidebarMenu } from './sidebar-menu';

test('opens on the browser with every part in the side strip', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await expect(orbit.window).toHaveURL(/\/browser$/);
    for (const part of ['browser', 'mail', 'calendar', 'todos', 'notes']) {
      await expect(orbit.window.getByTestId(`part-${part}`)).toBeVisible();
    }
    // Settings, downloads and the dock's pages are in the menu at the foot of the strip.
    await expect(orbit.window.getByTestId('sidebar-menu')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('keeps the colour scheme across a restart', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await chooseFromSidebarMenu(first.window, 'part-settings');
  await first.window.getByText('Dark', { exact: true }).click();
  await expect(first.window.locator('html')).toHaveAttribute('data-color-scheme', 'dark');
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await expect(second.window.locator('html')).toHaveAttribute('data-color-scheme', 'dark');
  } finally {
    await second.dispose();
  }
});

test('refuses to expose Node or Electron to its own pages', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    const exposed: ReadonlyArray<string> = await orbit.window.evaluate((): Array<string> =>
      ['require', 'process', 'ipcRenderer', 'electron'].filter((name: string): boolean => name in window),
    );
    expect(exposed).toEqual([]);
  } finally {
    await orbit.dispose();
  }
});

test('opens and closes browser tabs', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    const tabs: ReturnType<typeof orbit.window.locator> = orbit.window.locator('[data-testid^="tab-tab-"]');
    await expect(tabs).toHaveCount(1);
    await orbit.window.getByTestId('new-tab').click();
    await expect(tabs).toHaveCount(2);
    await orbit.window.locator('[data-testid^="close-tab-"]').last().click();
    await expect(tabs).toHaveCount(1);
  } finally {
    await orbit.dispose();
  }
});

test('makes File › New (⌘N) something new in the part showing, and a window in the browser', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await orbit.window.getByTestId('part-mail').click();
    await expect(orbit.window).toHaveURL(/\/mail$/);
    await ui.chooseMenuItem('File', 'New');
    await expect(orbit.window.getByTestId('compose-dialog')).toBeVisible();
    await orbit.window.getByTestId('compose-discard').click();
    await expect(orbit.window).toHaveURL(/\/mail$/);

    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window).toHaveURL(/\/calendar$/);
    await ui.chooseMenuItem('File', 'New');
    await expect(orbit.window.getByTestId('event-dialog')).toBeVisible();
    await orbit.window.keyboard.press('Escape');
    await expect(orbit.window.getByTestId('event-dialog')).toHaveCount(0);

    await orbit.window.getByTestId('part-todos').click();
    await expect(orbit.window).toHaveURL(/\/todos$/);
    await ui.chooseMenuItem('File', 'New');
    await expect(orbit.window.getByTestId('quick-add').locator('input')).toBeFocused();

    await orbit.window.getByTestId('part-notes').click();
    await expect(orbit.window).toHaveURL(/\/notes$/);
    await expect(orbit.window.getByText('No notes here yet')).toBeVisible();
    const notes: Locator = orbit.window.getByTestId('note-list').locator('pebble-list-item');
    await ui.chooseMenuItem('File', 'New');
    await expect(orbit.window.getByTestId('note-body')).toBeVisible();
    await expect(notes).toHaveCount(1);
    await expect(orbit.window).toHaveURL(/\/notes$/);
    // Again, from the same part: the query was cleared, so the item works every time.
    await fillNoteBody(orbit.window, '# First');
    await ui.chooseMenuItem('File', 'New');
    await expect(notes).toHaveCount(2);

    // Where there is nothing to make, and in the browser, it opens a window, as other browsers do.
    // The new window has the focus, so the next New goes to it, on the browser.
    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await expect(orbit.window).toHaveURL(/\/settings$/);
    await expect.poll((): number => ui.orbitWindows().length).toBe(1);
    await ui.chooseMenuItem('File', 'New');
    await expect.poll((): number => ui.orbitWindows().length).toBe(2);
    await ui.chooseMenuItem('File', 'New');
    await expect.poll((): number => ui.orbitWindows().length).toBe(3);
    expect(orbit.problems.seen).toEqual([]);
  } finally {
    await orbit.dispose();
  }
});

test('hides and shows the sidebar from the title strip, and remembers it', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await expect(first.window.getByTestId('side-strip')).toBeVisible();
  await first.window.getByTestId('side-strip-toggle').click();
  await expect(first.window.getByTestId('side-strip')).toBeHidden();
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await expect(second.window.getByTestId('side-strip')).toBeHidden();
    await second.window.getByTestId('side-strip-toggle').click();
    await expect(second.window.getByTestId('side-strip')).toBeVisible();
  } finally {
    await second.dispose();
  }
});

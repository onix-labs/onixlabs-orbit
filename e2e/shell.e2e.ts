import { expect, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

test('opens on the browser with every part in the side strip', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await expect(orbit.window).toHaveURL(/\/browser$/);
    for (const part of ['browser', 'mail', 'calendar', 'todos', 'notes', 'settings']) {
      await expect(orbit.window.getByTestId(`part-${part}`)).toBeVisible();
    }
  } finally {
    await orbit.dispose();
  }
});

test('keeps the colour scheme across a restart', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await first.window.getByTestId('part-settings').click();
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

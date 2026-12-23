import { rm } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { chooseFromSidebarMenu } from './sidebar-menu';

// The setup wizard (#77). Tests don't see it unless they ask for it.
const withSetup: Readonly<Record<string, string>> = { ORBIT_SHOW_SETUP: '1' };

test('a first start opens on setup, comes back if left part way, and not once finished', async (): Promise<void> => {
  test.setTimeout(90_000);
  const first: OrbitApp = await OrbitApp.launch(undefined, withSetup);
  let last: OrbitApp = first;
  try {
    await expect(first.window.getByTestId('setup-progress')).toHaveText('Step 1 of 4');
    await expect(first.window.getByTestId('side-strip')).toBeHidden();
    await first.window.getByTestId('setup-next').click();
    await expect(first.window.getByTestId('default-browser')).toBeVisible();
    await first.window.screenshot({ path: 'test-results/setup-2.png' });
    await first.close();

    const second: OrbitApp = await OrbitApp.launch(first.dataFolder, withSetup);
    last = second;
    await expect(second.window.getByTestId('setup-progress')).toHaveText('Step 1 of 4');
    await second.window.getByTestId('setup-next').click();
    await second.window.getByTestId('setup-next').click();
    await expect(second.window.getByTestId('add-icloud')).toBeVisible();
    await expect(second.window.getByTestId('add-pretend')).toBeHidden();
    await second.window.screenshot({ path: 'test-results/setup-3.png' });
    await second.window.getByTestId('setup-next').click();
    await second.window.screenshot({ path: 'test-results/setup-4.png' });
    await second.window.getByTestId('setup-finish').click();
    await expect(second.window).toHaveURL(/\/browser$/);
    await expect(second.window.getByTestId('side-strip')).toBeVisible();
    expect(second.problems.seen).toEqual([]);
    await second.close();

    const third: OrbitApp = await OrbitApp.launch(first.dataFolder, withSetup);
    last = third;
    await expect(third.window.getByTestId('side-strip')).toBeVisible();
    await expect(third.window).toHaveURL(/\/browser$/);
    await chooseFromSidebarMenu(third.window, 'part-settings');
    await third.window.getByRole('tab', { name: 'General' }).click();
    await third.window.getByTestId('open-setup').click();
    await expect(third.window.getByTestId('setup')).toBeVisible();
    await third.window.getByTestId('setup-skip').click();
    await expect(third.window.getByTestId('side-strip')).toBeVisible();
  } finally {
    await last.close();
    await rm(first.dataFolder, { recursive: true, force: true });
  }
});

test('an Orbit already in use never opens on setup', async (): Promise<void> => {
  // Started without the wizard, as every Orbit was before there was one.
  const before: OrbitApp = await OrbitApp.launch();
  await before.close();
  const after: OrbitApp = await OrbitApp.launch(before.dataFolder, withSetup);
  try {
    await expect(after.window).toHaveURL(/\/browser$/);
    await expect(after.window.getByTestId('side-strip')).toBeVisible();
  } finally {
    await after.dispose();
  }
});

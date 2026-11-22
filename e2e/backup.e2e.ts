import { readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { expect, type Page, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { chooseFromSidebarMenu } from './sidebar-menu';

async function openBackupSettings(window: Page): Promise<void> {
  await chooseFromSidebarMenu(window, 'part-settings');
  await window.getByRole('tab', { name: 'Backup' }).click();
  await expect(window.getByTestId('backup-settings')).toBeVisible();
}

async function writeNote(window: Page, text: string): Promise<void> {
  await window.getByTestId('part-notes').click();
  await window.getByTestId('new-note').click();
  await window.getByTestId('note-body').fill(text);
  await expect(window.getByTestId('save-state')).toHaveText('Saved');
}

async function backUpNow(window: Page): Promise<void> {
  await openBackupSettings(window);
  const listed: number = await window.getByTestId('restore-backup').count();
  await window.getByTestId('back-up-now').click();
  await expect(window.getByTestId('restore-backup')).toHaveCount(listed + 1);
}

test('backs up from Settings, and offers the backup when the database is damaged at start', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await writeNote(first.window, '# Passport number\n\nIn the drawer.');
  await writeNote(first.window, '# Boiler code\n\n1234');
  await backUpNow(first.window);
  await expect(first.window.getByTestId('last-backup')).not.toHaveText('Never');
  await first.close();

  // Damage the database as a failing disk might: what is there is no longer SQLite's.
  const database: string = join(first.dataFolder, 'orbit.sqlite');
  await rm(`${database}-wal`, { force: true });
  await rm(`${database}-shm`, { force: true });
  await writeFile(database, 'not a database any more '.repeat(500));

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder, { ORBIT_RECOVERY_ANSWER: 'restore' });
  try {
    await second.window.getByTestId('part-notes').click();
    await expect(second.window.getByTestId('note-Passport number')).toBeVisible();
    await expect(second.window.getByTestId('note-Boiler code')).toBeVisible();
    expect(await readdir(join(first.dataFolder, 'Damaged data'))).toHaveLength(1);
  } finally {
    await second.dispose();
  }
});

test('restores a backup from Settings, and the restore can be undone', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await writeNote(first.window, '# Kept\n\nFrom before.');
  await backUpNow(first.window);
  await writeNote(first.window, '# Added later\n\nAfter the backup.');
  await openBackupSettings(first.window);
  const closed: Promise<unknown> = first.application.waitForEvent('close');
  await first.window.getByTestId('backup-manual').getByTestId('restore-backup').click();
  await first.window.getByTestId('confirm-ok').click();
  // Restoring restarts Orbit; under test it only quits, and the test starts it again.
  await closed;

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await second.window.getByTestId('part-notes').click();
    await expect(second.window.getByTestId('note-Kept')).toBeVisible();
    await expect(second.window.getByTestId('note-Added later')).toHaveCount(0);
    await openBackupSettings(second.window);
    await expect(second.window.getByTestId('backup-before-restore')).toBeVisible();
  } finally {
    await second.dispose();
  }
});

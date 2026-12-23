import { mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, type Page, test } from '@playwright/test';

import { fillNoteBody } from './note-body';
import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';
import { closeSettings } from './settings-window';
import { chooseFromSidebarMenu } from './sidebar-menu';

async function openBackupSettings(window: Page): Promise<void> {
  await chooseFromSidebarMenu(window, 'part-settings');
  await window.getByRole('tab', { name: 'Backup' }).click();
  await expect(window.getByTestId('backup-settings')).toBeVisible();
}

async function writeNote(window: Page, text: string): Promise<void> {
  await window.getByTestId('part-notes').click();
  await window.getByTestId('new-note').click();
  await fillNoteBody(window, text);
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

test('keeps notes as plain files in a chosen folder, following changes, renames and deletions', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  const chosen: string = await mkdtemp(join(tmpdir(), 'orbit-e2e-mirror-'));
  const copy: string = join(await realpath(chosen), 'Orbit Notes');
  const files = async (): Promise<ReadonlyArray<string>> => (await readdir(copy)).sort();
  try {
    await writeNote(orbit.window, '# Shopping\n\nMilk');
    await openBackupSettings(orbit.window);
    await new OrbitUi(orbit).chooseInFileDialogs(chosen);
    await orbit.window.getByTestId('choose-notes-mirror').click();
    await expect(orbit.window.getByTestId('notes-mirror-folder')).toContainText('Orbit Notes');
    expect(await readFile(join(copy, 'Shopping.md'), 'utf8')).toContain('Milk');
    await closeSettings(orbit.window);

    await orbit.window.getByTestId('part-notes').click();
    await orbit.window.getByTestId('note-Shopping').click();
    await fillNoteBody(orbit.window, '# Groceries\n\nMilk and eggs');
    await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');
    await expect.poll(files, { timeout: 10_000 }).toEqual(['Groceries.md']);
    expect(await readFile(join(copy, 'Groceries.md'), 'utf8')).toContain('Milk and eggs');

    await orbit.window.getByTestId('note-menu').click();
    await orbit.window.getByTestId('trash-note').click();
    await expect.poll(files, { timeout: 10_000 }).toEqual([]);
  } finally {
    await orbit.dispose();
    await rm(chosen, { recursive: true, force: true });
  }
});

test('restores a backup from Settings, and the restore can be undone', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await writeNote(first.window, '# Kept\n\nFrom before.');
  await backUpNow(first.window);
  await closeSettings(first.window);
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

import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { BackupEntry } from '@shared/backup/backup-entry';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { BackupFolder } from './backup-folder';

const name: string = 'orbit-backup-2026-11-22T09-00-00-000Z-manual.sqlite';
const picture: string = `${'a'.repeat(64)}.png`;

describe('BackupFolder', (): void => {
  let root: string;
  let folder: BackupFolder;

  beforeEach(async (): Promise<void> => {
    root = await mkdtemp(join(tmpdir(), 'orbit-backup-folder-'));
    folder = new BackupFolder(join(root, 'Backups'), undefined);
    await folder.prepare();
  });

  afterEach(async (): Promise<void> => {
    await rm(root, { recursive: true, force: true });
  });

  it('lists only files with the names Orbit gives its backups, never links', async (): Promise<void> => {
    await writeFile(join(folder.path, name), 'x');
    await writeFile(join(folder.path, 'holiday.jpg'), 'x');
    await writeFile(join(root, 'elsewhere.sqlite'), 'x');
    await symlink(
      join(root, 'elsewhere.sqlite'),
      join(folder.path, 'orbit-backup-2026-11-23T09-00-00-000Z-manual.sqlite'),
    );

    const backups: ReadonlyArray<BackupEntry> = await folder.list();

    expect(backups.map((backup: BackupEntry): string => backup.name)).toEqual([name]);
  });

  it('refuses names that could reach outside the folder or name another file', async (): Promise<void> => {
    await writeFile(join(root, 'orbit.sqlite'), 'x');
    for (const bad of ['../orbit.sqlite', `../${name}`, '/etc/passwd', 'holiday.jpg', `${name}/..`, '']) {
      await expect(folder.pathOf(bad)).rejects.toThrow();
    }
  });

  it('refuses a backup name that is a link planted in the folder', async (): Promise<void> => {
    await writeFile(join(root, 'secret'), 'x');
    await symlink(join(root, 'secret'), join(folder.path, name));

    await expect(folder.pathOf(name)).rejects.toThrow(/not there/);
  });

  it('never prunes a file it did not name', async (): Promise<void> => {
    await writeFile(join(folder.path, 'my-notes.txt'), 'mine');
    await writeFile(join(folder.path, name), 'x');

    await folder.prune(0);

    expect(await readFile(join(folder.path, 'my-notes.txt'), 'utf8')).toBe('mine');
  });

  it('never writes through a link planted where a picture goes', async (): Promise<void> => {
    const notes: string = join(root, 'notes');
    const target: string = join(root, 'target.txt');
    await mkdir(notes);
    await writeFile(join(notes, picture), 'picture bytes');
    await writeFile(target, 'untouched');
    await symlink(target, join(folder.path, 'attachments', picture));

    await folder.keepFiles(notes);

    expect(await readFile(target, 'utf8')).toBe('untouched');
  });

  it('never restores a picture through a link planted in the notes folder', async (): Promise<void> => {
    const notes: string = join(root, 'notes');
    await mkdir(notes);
    await writeFile(join(notes, picture), 'picture bytes');
    const kept: ReadonlyArray<string> = await folder.keepFiles(notes);
    const temporary: string = folder.temporaryPath();
    await writeFile(temporary, 'x');
    await folder.commit(temporary, name, kept);
    const target: string = join(root, 'target.txt');
    await writeFile(target, 'untouched');
    await rm(join(notes, picture));
    await symlink(target, join(notes, picture));

    await folder.restoreFiles(name, notes);

    expect(await readFile(target, 'utf8')).toBe('untouched');
  });

  it('refuses to restore pictures into a notes folder that was swapped for a link', async (): Promise<void> => {
    const elsewhere: string = join(root, 'elsewhere');
    await mkdir(elsewhere);
    await symlink(elsewhere, join(root, 'notes'));

    await expect(folder.restoreFiles(name, join(root, 'notes'))).rejects.toThrow(/link/);
  });
});

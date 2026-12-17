import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { BackupEntry } from '@shared/backup/backup-entry';
import { BackupFrequency } from '@shared/backup/backup-frequency';
import type { BackupOverview } from '@shared/backup/backup-overview';
import { BackupReason } from '@shared/backup/backup-reason';
import { DatabaseHealth } from '@shared/backup/database-health';
import type { Attachment } from '@shared/notes/attachment';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AttachmentStore } from '../notes/attachments/attachment-store';
import { NodeNoteFiles } from '../notes/files/node-note-files';
import { NotesRowMapper } from '../notes/storage/notes-row-mapper';
import { SecretStore } from '../secrets/secret-store';
import { Database } from '../storage/database';
import type { SqliteRow } from '../storage/sqlite-row';
import type { SqliteStatement } from '../storage/sqlite-statement';
import type { SqliteValue } from '../storage/sqlite-value';
import { MaskingEncryption } from '../testing/masking-encryption';
import { BackupConfigFile } from './backup-config-file';
import { BackupService } from './backup-service';
import { createSilentLogger } from '../testing/create-silent-logger';
import { BackupTestRig } from './testing/backup-test-rig';

const hour: number = 60 * 60 * 1000;
const pixel: string =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/** A database whose every check finds damage, as SQLite's `quick_check` does on a damaged file. */
class DamagedDatabase extends Database {
  public async query(sql: string, _parameters: ReadonlyArray<SqliteValue>): Promise<ReadonlyArray<SqliteRow>> {
    return Promise.resolve(sql.startsWith('PRAGMA quick_check') ? [{ quick_check: 'row 3 missing from index' }] : []);
  }

  public async transaction(_statements: ReadonlyArray<SqliteStatement>): Promise<void> {
    await Promise.resolve();
  }

  public async close(): Promise<void> {
    await Promise.resolve();
  }
}

describe('BackupService', (): void => {
  let rig: BackupTestRig;

  beforeEach(async (): Promise<void> => {
    rig = await BackupTestRig.create();
  });

  afterEach(async (): Promise<void> => {
    await rig.dispose();
  });

  it('copies the whole database, notes and settings alike, with SQLite’s own copy', async (): Promise<void> => {
    await rig.notes.createNote({ title: 'Groceries', body: 'Milk' });
    await rig.database.transaction([
      { sql: "INSERT INTO settings (key, value) VALUES ('colorScheme', '\"dark\"')", parameters: [] },
    ]);

    const backup: BackupEntry = await rig.backups.backUp(BackupReason.Manual);

    expect(backup.reason).toBe(BackupReason.Manual);
    expect(backup.createdAt).toBe('2026-11-22T09:00:00.000Z');
    const path: string = join(rig.paths.defaultBackupFolder, backup.name);
    expect(rig.inspector.check(path)).toBe('healthy');
    await rig.close();
    await rm(rig.paths.databasePath);
    await writeFile(rig.paths.databasePath, await readFile(path));
    await rig.open();
    expect((await rig.notes.findNote('Groceries'))?.body).toBe('Milk');
    expect(await rig.database.query("SELECT value FROM settings WHERE key = 'colorScheme'", [])).toHaveLength(1);
  });

  it('keeps the note pictures beside the backups, once for all of them', async (): Promise<void> => {
    await rig.notes.addAttachment({ fileName: 'dot.png', dataUrl: pixel });
    await rig.backups.backUp(BackupReason.Manual);
    rig.clock.advance(1000);
    await rig.backups.backUp(BackupReason.Manual);

    const kept: ReadonlyArray<string> = await readdir(join(rig.paths.defaultBackupFolder, 'attachments'));
    expect(kept).toHaveLength(1);
    expect(kept[0]).toMatch(/^[0-9a-f]{64}\.png$/);
  });

  it('keeps a to-do’s files beside the backups too, as they share the notes’ store', async (): Promise<void> => {
    const store: AttachmentStore = new AttachmentStore(
      rig.database,
      new NodeNoteFiles(),
      rig.paths.attachmentsFolder,
      new NotesRowMapper(),
      rig.clock,
    );
    const file: Attachment = await store.addBytes('Quote.pdf', Buffer.from('%PDF-1.7 quote'));
    await rig.database.transaction([
      {
        sql: `INSERT INTO todo_attachments (todo_id, attachment_id, file_name, media_type, size, added_at)
          VALUES ('todo-1', ?, 'Quote.pdf', 'application/pdf', 14, '2026-11-22T09:00:00.000Z')`,
        parameters: [file.id],
      },
    ]);

    const backup: BackupEntry = await rig.backups.backUp(BackupReason.Manual);

    expect(await readdir(join(rig.paths.defaultBackupFolder, 'attachments'))).toEqual([file.id]);
    // The list of files the backup needs, which a restore puts back.
    const manifest: string = await readFile(join(rig.paths.defaultBackupFolder, `${backup.name}.json`), 'utf8');
    expect(JSON.parse(manifest)).toEqual([file.id]);
  });

  it('keeps only the newest backups, and the pictures they still need', async (): Promise<void> => {
    await rig.backups.update({ keep: 5 });
    await rig.notes.addAttachment({ fileName: 'dot.png', dataUrl: pixel });
    for (let count: number = 0; count < 7; count++) {
      if (count === 1) {
        await rm(rig.paths.attachmentsFolder, { recursive: true });
        await mkdir(rig.paths.attachmentsFolder);
      }
      await rig.backups.backUp(BackupReason.Scheduled);
      rig.clock.advance(hour);
    }

    const overview: BackupOverview = await rig.backups.overview();
    expect(overview.backups).toHaveLength(5);
    expect(overview.backups[0]?.createdAt).toBe('2026-11-22T15:00:00.000Z');
    // The picture only the pruned first backup needed has gone too.
    expect(await readdir(join(rig.paths.defaultBackupFolder, 'attachments'))).toHaveLength(0);
  });

  it('keeps saved passwords locked to this computer inside a backup', async (): Promise<void> => {
    await new SecretStore(rig.database, new MaskingEncryption()).save('mail:token', 'hunter2-the-password');

    const backup: BackupEntry = await rig.backups.backUp(BackupReason.Manual);

    const bytes: Buffer = await readFile(join(rig.paths.defaultBackupFolder, backup.name));
    expect(bytes.includes('hunter2-the-password')).toBe(false);
  });

  it('never backs up a damaged database, says why, and alerts after repeated failures', async (): Promise<void> => {
    const service: BackupService = new BackupService(
      new DamagedDatabase(),
      rig.paths,
      new BackupConfigFile(rig.paths.configPath),
      rig.inspector,
      rig.pending,
      rig.restarter,
      rig.alerts,
      createSilentLogger(),
      (): Date => rig.clock.now(),
    );

    await expect(service.backUp(BackupReason.Manual)).rejects.toThrow(/damage/);
    await expect(service.backUp(BackupReason.Manual)).rejects.toThrow(/damage/);

    const overview: BackupOverview = await service.overview();
    expect(overview.backups).toHaveLength(0);
    expect(overview.status.databaseHealth).toBe(DatabaseHealth.Damaged);
    expect(overview.status.failuresInARow).toBe(2);
    expect(overview.status.lastError).toMatch(/damaged copy would push out a good one/);
    expect(rig.alerts.messages).toHaveLength(1);
  });

  it('backs up when the schedule says so, and waits a while after a failure', async (): Promise<void> => {
    await rig.backups.update({ frequency: BackupFrequency.Daily });
    await rig.backups.backUpIfDue();
    expect((await rig.backups.overview()).backups).toHaveLength(1);

    rig.clock.advance(23 * hour);
    await rig.backups.backUpIfDue();
    expect((await rig.backups.overview()).backups).toHaveLength(1);

    rig.clock.advance(hour);
    await rig.backups.backUpIfDue();
    expect((await rig.backups.overview()).backups).toHaveLength(2);
  });

  it('remembers its settings and record in a file beside the database', async (): Promise<void> => {
    await rig.backups.update({ frequency: BackupFrequency.Weekly, keep: 20 });
    await rig.backups.backUp(BackupReason.Manual);

    await rig.close();
    await rig.open();

    const overview: BackupOverview = await rig.backups.overview();
    expect(overview.settings).toMatchObject({ frequency: BackupFrequency.Weekly, keep: 20, isDefaultFolder: true });
    expect(overview.status.lastSucceededAt).toBe('2026-11-22T09:00:00.000Z');
  });

  it('restores by restarting, only with a sound backup it listed', async (): Promise<void> => {
    const backup: BackupEntry = await rig.backups.backUp(BackupReason.Manual);

    expect(await rig.backups.restore('../orbit.sqlite')).toBe(false);
    expect(await rig.backups.restore('orbit-backup-2026-11-22T09-00-00-000Z-other.sqlite')).toBe(false);
    expect(rig.restarter.restarts).toBe(0);

    expect(await rig.backups.restore(backup.name)).toBe(true);
    expect(rig.restarter.restarts).toBe(1);
    expect(existsSync(rig.paths.pendingRestorePath)).toBe(true);
  });

  it('refuses to restore a backup that is damaged', async (): Promise<void> => {
    const backup: BackupEntry = await rig.backups.backUp(BackupReason.Manual);
    await writeFile(join(rig.paths.defaultBackupFolder, backup.name), 'not a database at all'.repeat(100));

    expect(await rig.backups.restore(backup.name)).toBe(false);
    expect(rig.restarter.restarts).toBe(0);
  });

  it('writes nothing to a chosen folder that was later swapped for a link to somewhere else', async (): Promise<void> => {
    const chosen: string = join(rig.folder, 'Chosen');
    const elsewhere: string = join(rig.folder, 'Elsewhere');
    await mkdir(chosen);
    await mkdir(elsewhere);
    await rig.backups.useFolder(chosen);
    await rm(chosen, { recursive: true });
    await symlink(elsewhere, chosen);

    await expect(rig.backups.backUp(BackupReason.Manual)).rejects.toThrow(/replaced by a link/);

    expect(await readdir(elsewhere)).toHaveLength(0);
    expect((await rig.backups.overview()).status.lastError).toMatch(/Choose the folder again/);
  });

  it('backs up into a chosen folder that is itself a link, as chosen', async (): Promise<void> => {
    const real: string = join(rig.folder, 'Drive');
    const link: string = join(rig.folder, 'Drive link');
    await mkdir(real);
    await symlink(real, link);
    await rig.backups.useFolder(link);

    await rig.backups.backUp(BackupReason.Manual);

    expect((await readdir(real)).some((name: string): boolean => name.endsWith('-manual.sqlite'))).toBe(true);
  });

  it('runs one backup at a time', async (): Promise<void> => {
    const [first, second]: ReadonlyArray<BackupEntry> = await Promise.all([
      rig.backups.backUp(BackupReason.Manual),
      rig.backups.backUp(BackupReason.Manual),
    ]);
    expect(first?.name).toBe(second?.name);
    expect((await rig.backups.overview()).backups).toHaveLength(1);
  });
});

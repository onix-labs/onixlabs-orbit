import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { BackupEntry } from '@shared/backup/backup-entry';
import { BackupReason } from '@shared/backup/backup-reason';
import type { NoteSummary } from '@shared/notes/note-summary';
import { NoteScope } from '@shared/notes/note-scope';
import { NoteSort } from '@shared/notes/note-sort';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createSilentLogger } from '../testing/create-silent-logger';
import { DatabaseRestorer } from './database-restorer';
import { RecoveryAnswer } from './recovery-answer';
import { ScriptedRecoveryPrompt } from './scripted-recovery-prompt';
import { StartupRecovery } from './startup-recovery';
import { BackupTestRig } from './testing/backup-test-rig';

const pixel: string =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('StartupRecovery', (): void => {
  let rig: BackupTestRig;

  beforeEach(async (): Promise<void> => {
    rig = await BackupTestRig.create();
  });

  afterEach(async (): Promise<void> => {
    await rig.dispose();
  });

  function recoveryWith(prompt: ScriptedRecoveryPrompt): StartupRecovery {
    return new StartupRecovery(
      rig.paths,
      rig.inspector,
      new DatabaseRestorer(rig.paths, rig.inspector, (): Date => rig.clock.now()),
      rig.pending,
      prompt,
      createSilentLogger(),
    );
  }

  async function titles(): Promise<ReadonlyArray<string>> {
    const notes: ReadonlyArray<NoteSummary> = await rig.notes.listNotes({ scope: NoteScope.All, sort: NoteSort.Title });
    return notes.map((note: NoteSummary): string => note.title).sort();
  }

  async function damageTheDatabase(): Promise<void> {
    await rig.close();
    await writeFile(rig.paths.databasePath, 'this is not a database any more '.repeat(200));
  }

  it('restores the newest backup over a damaged database, and every note is there', async (): Promise<void> => {
    for (let count: number = 1; count <= 25; count++) {
      await rig.notes.createNote({ title: `Note ${String(count).padStart(2, '0')}`, body: `Body ${String(count)}` });
    }
    const picture: string = (await rig.notes.addAttachment({ fileName: 'dot.png', dataUrl: pixel })).id;
    await rig.backups.backUp(BackupReason.Scheduled);
    const expected: ReadonlyArray<string> = await titles();
    await damageTheDatabase();
    await writeFile(join(rig.paths.attachmentsFolder, picture), '');
    const prompt: ScriptedRecoveryPrompt = new ScriptedRecoveryPrompt(RecoveryAnswer.Restore);

    expect(await recoveryWith(prompt).prepare(rig.backups.folder)).toBe(true);
    await rig.open();

    expect(prompt.asked[0]?.reason).toBe(BackupReason.Scheduled);
    expect(await titles()).toEqual(expected);
    expect(expected).toHaveLength(25);
    // The damaged file is kept, not deleted.
    expect(await readdir(rig.paths.damagedFolder)).toHaveLength(1);
  });

  it('puts back a picture missing from the notes folder', async (): Promise<void> => {
    const picture: string = (await rig.notes.addAttachment({ fileName: 'dot.png', dataUrl: pixel })).id;
    const backup: BackupEntry = await rig.backups.backUp(BackupReason.Manual);
    await rig.close();
    await writeFile(rig.paths.databasePath, 'garbage'.repeat(500));
    const { rm } = await import('node:fs/promises');
    await rm(join(rig.paths.attachmentsFolder, picture));

    await recoveryWith(new ScriptedRecoveryPrompt(RecoveryAnswer.Restore)).prepare(rig.backups.folder);

    expect(backup.name).toMatch(/-manual\.sqlite$/);
    expect(existsSync(join(rig.paths.attachmentsFolder, picture))).toBe(true);
  });

  it('passes over a newest backup that is itself damaged', async (): Promise<void> => {
    await rig.notes.createNote({ title: 'Kept' });
    await rig.backups.backUp(BackupReason.Manual);
    rig.clock.advance(60_000);
    const newest: BackupEntry = await rig.backups.backUp(BackupReason.Manual);
    await writeFile(join(rig.paths.defaultBackupFolder, newest.name), 'broken'.repeat(100));
    await damageTheDatabase();
    const prompt: ScriptedRecoveryPrompt = new ScriptedRecoveryPrompt(RecoveryAnswer.Restore);

    await recoveryWith(prompt).prepare(rig.backups.folder);
    await rig.open();

    expect(prompt.asked[0]?.name).not.toBe(newest.name);
    expect(await titles()).toEqual(['Kept']);
  });

  it('quits without touching anything when the user chooses to', async (): Promise<void> => {
    await rig.backups.backUp(BackupReason.Manual);
    await damageTheDatabase();
    const before: Buffer = await readFile(rig.paths.databasePath);

    expect(await recoveryWith(new ScriptedRecoveryPrompt(RecoveryAnswer.Quit)).prepare(rig.backups.folder)).toBe(false);

    expect(await readFile(rig.paths.databasePath)).toEqual(before);
    expect(existsSync(rig.paths.damagedFolder)).toBe(false);
  });

  it('starts afresh without a backup only when asked, keeping the damaged file', async (): Promise<void> => {
    await damageTheDatabase();
    const prompt: ScriptedRecoveryPrompt = new ScriptedRecoveryPrompt(RecoveryAnswer.StartFresh);

    expect(await recoveryWith(prompt).prepare(rig.backups.folder)).toBe(true);

    expect(prompt.asked).toEqual([undefined]);
    expect(existsSync(rig.paths.databasePath)).toBe(false);
    expect(await readdir(rig.paths.damagedFolder)).toHaveLength(1);
  });

  it('asks nothing when the database is sound or new', async (): Promise<void> => {
    const prompt: ScriptedRecoveryPrompt = new ScriptedRecoveryPrompt(RecoveryAnswer.Quit);
    await rig.close();
    expect(await recoveryWith(prompt).prepare(rig.backups.folder)).toBe(true);
    expect(prompt.asked).toHaveLength(0);
  });

  it('carries out a restore asked for, keeping what was there as a backup to undo it', async (): Promise<void> => {
    await rig.notes.createNote({ title: 'Before' });
    const backup: BackupEntry = await rig.backups.backUp(BackupReason.Manual);
    await rig.notes.createNote({ title: 'After' });
    rig.clock.advance(60_000);
    expect(await rig.backups.restore(backup.name)).toBe(true);
    await rig.close();

    await recoveryWith(new ScriptedRecoveryPrompt(RecoveryAnswer.Quit)).prepare(rig.backups.folder);
    await rig.open();

    expect(await titles()).toEqual(['Before']);
    expect(existsSync(rig.paths.pendingRestorePath)).toBe(false);
    const undo: BackupEntry | undefined = (await rig.backups.overview()).backups.find(
      (entry: BackupEntry): boolean => entry.reason === BackupReason.BeforeRestore,
    );
    expect(undo).toBeDefined();

    // Restoring the "before restore" backup undoes the restore.
    expect(await rig.backups.restore(undo?.name ?? '')).toBe(true);
    await rig.close();
    await recoveryWith(new ScriptedRecoveryPrompt(RecoveryAnswer.Quit)).prepare(rig.backups.folder);
    await rig.open();
    expect(await titles()).toEqual(['After', 'Before']);
  });

  it('says so and changes nothing when a restore asked for can’t be done', async (): Promise<void> => {
    await rig.notes.createNote({ title: 'Current' });
    const backup: BackupEntry = await rig.backups.backUp(BackupReason.Manual);
    await rig.backups.restore(backup.name);
    await rig.close();
    await writeFile(join(rig.paths.defaultBackupFolder, backup.name), 'broken'.repeat(100));
    const prompt: ScriptedRecoveryPrompt = new ScriptedRecoveryPrompt(RecoveryAnswer.Quit);

    expect(await recoveryWith(prompt).prepare(rig.backups.folder)).toBe(true);
    await rig.open();

    expect(prompt.failures).toHaveLength(1);
    expect(await titles()).toEqual(['Current']);
  });
});

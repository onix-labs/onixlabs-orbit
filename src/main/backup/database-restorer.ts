import { copyFile, mkdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { BackupReason } from '@shared/backup/backup-reason';

import { BackupError } from './backup-error';
import { backupFileName } from './backup-file-name';
import type { BackupFolder } from './backup-folder';
import type { DataPaths } from './data-paths';
import { DatabaseFileState } from './database-file-state';
import type { SqliteFileInspector } from './sqlite-file-inspector';

// SQLite's write-ahead log and its index, beside the database in WAL mode.
const companions: ReadonlyArray<string> = ['-wal', '-shm'];

/**
 * Puts a backup in the database's place while Orbit has the database closed (at start, before it
 * opens it). What was there first is kept: as a "before restore" backup, so the restore can be
 * undone, or, when SQLite can't read it, moved to the "Damaged data" folder. Nothing is deleted.
 */
export class DatabaseRestorer {
  public constructor(
    private readonly paths: DataPaths,
    private readonly inspector: SqliteFileInspector,
    private readonly now: () => Date,
  ) {}

  /**
   * @param folder The backup folder.
   * @param name The backup.
   */
  public async restore(folder: BackupFolder, name: string): Promise<void> {
    await folder.prepare();
    const backup: string = await folder.pathOf(name);
    if (this.inspector.check(backup) !== DatabaseFileState.Healthy) {
      throw new BackupError('That backup is damaged, so Orbit left everything as it was.');
    }
    await this.setAside(folder);
    const incoming: string = `${this.paths.databasePath}.restoring`;
    await copyFile(backup, incoming);
    await this.removeCompanions();
    await rename(incoming, this.paths.databasePath);
    await folder.restoreFiles(name, this.paths.attachmentsFolder);
  }

  /**
   * Keeps the database that is there now: as a backup when SQLite can read it, else moved aside.
   * @param folder The backup folder.
   */
  public async setAside(folder: BackupFolder): Promise<void> {
    const state: DatabaseFileState = this.inspector.glance(this.paths.databasePath);
    if (state === DatabaseFileState.Missing) {
      return;
    }
    if (state === DatabaseFileState.Healthy && (await this.keepAsBackup(folder))) {
      return;
    }
    await this.moveDamaged();
  }

  /** Moves the database (and its log) into the "Damaged data" folder, so Orbit can start without it. */
  public async moveDamaged(): Promise<void> {
    await mkdir(this.paths.damagedFolder, { recursive: true });
    const stamp: string = this.now().toISOString().replace(/[:.]/g, '-');
    for (const suffix of ['', ...companions]) {
      try {
        await rename(
          `${this.paths.databasePath}${suffix}`,
          join(this.paths.damagedFolder, `orbit-${stamp}.sqlite${suffix}`),
        );
      } catch (error: unknown) {
        if (!this.isMissing(error)) {
          throw error;
        }
      }
    }
  }

  private async keepAsBackup(folder: BackupFolder): Promise<boolean> {
    const temporary: string = folder.temporaryPath();
    try {
      await folder.prepare();
      this.inspector.copy(this.paths.databasePath, temporary);
      const kept: ReadonlyArray<string> = await folder.keepFiles(this.paths.attachmentsFolder);
      await folder.commit(temporary, backupFileName(this.now(), BackupReason.BeforeRestore), kept);
      return true;
    } catch {
      await folder.discard(temporary);
      return false;
    }
  }

  private async removeCompanions(): Promise<void> {
    for (const suffix of companions) {
      await rm(`${this.paths.databasePath}${suffix}`, { force: true });
    }
  }

  private isMissing(error: unknown): boolean {
    return error instanceof Error && 'code' in error && error.code === 'ENOENT';
  }
}

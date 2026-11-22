import type { BackupEntry } from '@shared/backup/backup-entry';

import type { AppLogger } from '../logging/app-logger';
import { BackupError } from './backup-error';
import { BackupFolder } from './backup-folder';
import type { DataPaths } from './data-paths';
import { DatabaseFileState } from './database-file-state';
import type { DatabaseRestorer } from './database-restorer';
import type { PendingRestore } from './pending-restore';
import type { PendingRestoreFile } from './pending-restore-file';
import { RecoveryAnswer } from './recovery-answer';
import type { RecoveryPrompt } from './recovery-prompt';
import type { SqliteFileInspector } from './sqlite-file-inspector';

/**
 * Runs at start, before the database opens: carries out a restore the user asked for, then looks
 * at the database. When SQLite can't read it, Orbit says so and offers the newest backup that is
 * sound, rather than failing or quietly starting empty.
 */
export class StartupRecovery {
  public constructor(
    private readonly paths: DataPaths,
    private readonly inspector: SqliteFileInspector,
    private readonly restorer: DatabaseRestorer,
    private readonly pending: PendingRestoreFile,
    private readonly prompt: RecoveryPrompt,
    private readonly logger: AppLogger,
  ) {}

  /**
   * @param folder The backup folder in the settings.
   * @returns Returns `false` when the user chose to quit.
   */
  public async prepare(folder: BackupFolder): Promise<boolean> {
    await this.runPendingRestore();
    if (this.inspector.glance(this.paths.databasePath) !== DatabaseFileState.Damaged) {
      return true;
    }
    this.logger.error('backup', 'The database is damaged.');
    const newest: BackupEntry | undefined = await this.newestSound(folder);
    const answer: RecoveryAnswer = await this.prompt.ask(newest);
    if (answer === RecoveryAnswer.Restore && newest !== undefined) {
      await this.restorer.restore(folder, newest.name);
      this.logger.info('backup', `Restored ${newest.name} in place of the damaged database.`);
      return true;
    }
    if (answer === RecoveryAnswer.StartFresh && newest === undefined) {
      await this.restorer.moveDamaged();
      this.logger.warn('backup', 'Started with empty data; the damaged database was moved aside.');
      return true;
    }
    return false;
  }

  private async runPendingRestore(): Promise<void> {
    const pending: PendingRestore | undefined = await this.pending.take();
    if (pending === undefined) {
      return;
    }
    try {
      await this.restorer.restore(new BackupFolder(pending.folder, pending.folderRealPath), pending.name);
      this.logger.info('backup', `Restored ${pending.name}.`);
    } catch (error: unknown) {
      this.logger.error('backup', `Could not restore ${pending.name}.`, error);
      await this.prompt.tellRestoreFailed(
        error instanceof BackupError ? error.message : 'Orbit could not read or copy the backup.',
      );
    }
  }

  private async newestSound(folder: BackupFolder): Promise<BackupEntry | undefined> {
    for (const backup of await folder.list()) {
      try {
        if (this.inspector.check(await folder.pathOf(backup.name)) === DatabaseFileState.Healthy) {
          return backup;
        }
      } catch {
        // Gone or not a plain file: try the next one.
      }
    }
    return undefined;
  }
}

import { realpath } from 'node:fs/promises';

import type { BackupEntry } from '@shared/backup/backup-entry';
import { BackupFrequency } from '@shared/backup/backup-frequency';
import type { BackupOverview } from '@shared/backup/backup-overview';
import type { BackupOverviewListener } from '@shared/backup/backup-overview-listener';
import { BackupReason } from '@shared/backup/backup-reason';
import type { BackupSettingsUpdate } from '@shared/backup/backup-settings-update';
import { DatabaseHealth } from '@shared/backup/database-health';

import type { AppLogger } from '../logging/app-logger';
import type { Database } from '../storage/database';
import type { SqliteRow } from '../storage/sqlite-row';
import type { AppRestarter } from './app-restarter';
import type { BackupAlerts } from './backup-alerts';
import type { BackupConfig } from './backup-config';
import type { BackupConfigFile } from './backup-config-file';
import { BackupError } from './backup-error';
import { backupFileName } from './backup-file-name';
import { BackupFolder } from './backup-folder';
import type { DataPaths } from './data-paths';
import { DatabaseFileState } from './database-file-state';
import type { PendingRestoreFile } from './pending-restore-file';
import type { SqliteFileInspector } from './sqlite-file-inspector';

const hour: number = 60 * 60 * 1000;
const intervals: ReadonlyMap<BackupFrequency, number> = new Map<BackupFrequency, number>([
  [BackupFrequency.Hourly, hour],
  [BackupFrequency.Daily, 24 * hour],
  [BackupFrequency.Weekly, 7 * 24 * hour],
]);
/** How long after a failed try the schedule tries again. */
const retryAfter: number = 30 * 60 * 1000;
/** After how many failures in a row the user is told, outside Settings. */
const alertAfter: number = 2;

/**
 * Orbit's backups while it runs: on a schedule, before the database's layout changes, and when the
 * user asks. Each is SQLite's own consistent copy of the whole database (`VACUUM INTO`), with the
 * notes' pictures and files beside it, so to-dos, settings and everything else come too. Secrets
 * stay encrypted with this computer's key inside the copy, so a backup taken elsewhere can't
 * reveal a password or sign-in.
 *
 * The whole database is checked before each backup, and a damaged one is never backed up: a bad
 * copy must never push the last good one out. Backups run one at a time.
 */
export class BackupService {
  private config: BackupConfig;
  private health: DatabaseHealth = DatabaseHealth.Unchecked;
  private running: Promise<BackupEntry> | undefined = undefined;
  private readonly listeners: Set<BackupOverviewListener> = new Set<BackupOverviewListener>();

  public constructor(
    private readonly database: Database,
    private readonly paths: DataPaths,
    private readonly configFile: BackupConfigFile,
    private readonly inspector: SqliteFileInspector,
    private readonly pending: PendingRestoreFile,
    private readonly restarter: AppRestarter,
    private readonly alerts: BackupAlerts,
    private readonly logger: AppLogger,
    private readonly now: () => Date,
  ) {
    this.config = configFile.read();
  }

  /** The backup folder in use. */
  public get folder(): BackupFolder {
    return new BackupFolder(this.config.folder ?? this.paths.defaultBackupFolder, this.config.folderRealPath);
  }

  public async overview(): Promise<BackupOverview> {
    return {
      settings: {
        folder: this.folder.path,
        isDefaultFolder: this.config.folder === undefined,
        frequency: this.config.frequency,
        keep: this.config.keep,
      },
      status: {
        lastSucceededAt: this.config.lastSucceededAt,
        lastFailedAt: this.config.lastFailedAt,
        lastError: this.config.lastError,
        failuresInARow: this.config.failuresInARow,
        isRunning: this.running !== undefined,
        databaseHealth: this.health,
      },
      backups: await this.folder.list(),
    };
  }

  public onChanged(listener: BackupOverviewListener): void {
    this.listeners.add(listener);
  }

  /**
   * Backs up now, or joins the backup already running.
   * @param reason Why.
   * @returns Returns the backup made.
   */
  public async backUp(reason: BackupReason): Promise<BackupEntry> {
    this.running ??= this.run(reason).finally((): void => {
      this.running = undefined;
      void this.announce();
    });
    void this.announce();
    return this.running;
  }

  /** Backs up when the schedule says one is due and the last try didn't just fail. */
  public async backUpIfDue(): Promise<void> {
    const now: number = this.now().getTime();
    const interval: number = intervals.get(this.config.frequency) ?? 24 * hour;
    const last: number = this.timeOf(this.config.lastSucceededAt);
    const lastFailure: number = this.timeOf(this.config.lastFailedAt);
    if (now - last < interval || now - lastFailure < retryAfter || this.running !== undefined) {
      return;
    }
    try {
      await this.backUp(BackupReason.Scheduled);
    } catch {
      // Recorded in the status, which Settings › Backup shows.
    }
  }

  /** Checks every page of the database on the storage thread. */
  public async checkHealth(): Promise<DatabaseHealth> {
    try {
      const rows: ReadonlyArray<SqliteRow> = await this.database.query('PRAGMA quick_check', []);
      this.health =
        rows.length === 1 && rows[0]?.['quick_check'] === 'ok' ? DatabaseHealth.Healthy : DatabaseHealth.Damaged;
    } catch {
      this.health = DatabaseHealth.Damaged;
    }
    if (this.health === DatabaseHealth.Damaged) {
      this.logger.error('backup', 'SQLite found damage in the database.');
    }
    await this.announce();
    return this.health;
  }

  public async update(update: BackupSettingsUpdate): Promise<BackupOverview> {
    await this.save({
      ...this.config,
      frequency: update.frequency ?? this.config.frequency,
      keep: update.keep ?? this.config.keep,
    });
    return this.overview();
  }

  /**
   * Uses a folder the user picked in the system's picker, pinned to where it really is.
   * @param folder The folder.
   */
  public async useFolder(folder: string): Promise<BackupOverview> {
    const real: string = await realpath(folder);
    await this.save({ ...this.config, folder, folderRealPath: real });
    return this.overview();
  }

  public async useDefaultFolder(): Promise<BackupOverview> {
    await this.save({ ...this.config, folder: undefined, folderRealPath: undefined });
    return this.overview();
  }

  /**
   * Restores a backup: checks it, then restarts Orbit, which puts it in place before the database
   * opens, keeping what is there now as a "before restore" backup.
   * @param name The backup, as listed.
   * @returns Returns `false` when the backup is missing or damaged (nothing changes).
   */
  public async restore(name: string): Promise<boolean> {
    const folder: BackupFolder = this.folder;
    let path: string;
    try {
      path = await folder.pathOf(name);
    } catch {
      return false;
    }
    if (this.inspector.check(path) !== DatabaseFileState.Healthy) {
      await this.save({ ...this.config, lastError: `The backup ${name} is damaged, so Orbit did not restore it.` });
      return false;
    }
    await this.pending.save({ folder: folder.path, folderRealPath: this.config.folderRealPath, name });
    this.logger.info('backup', `Restarting to restore ${name}.`);
    this.restarter.restart();
    return true;
  }

  private async run(reason: BackupReason): Promise<BackupEntry> {
    const folder: BackupFolder = this.folder;
    const temporary: string = folder.temporaryPath();
    try {
      if ((await this.checkHealth()) === DatabaseHealth.Damaged) {
        throw new BackupError(
          'Orbit found damage in its data, so it did not back it up: a damaged copy would push out a good one. Restore a backup below.',
        );
      }
      await folder.prepare();
      await this.database.query('VACUUM INTO ?', [temporary]);
      const kept: ReadonlyArray<string> = await folder.keepFiles(this.paths.attachmentsFolder);
      const name: string = backupFileName(this.now(), reason);
      await folder.commit(temporary, name, kept);
      await folder.prune(this.config.keep);
      await this.save({
        ...this.config,
        lastSucceededAt: this.now().toISOString(),
        lastError: undefined,
        failuresInARow: 0,
      });
      this.logger.info('backup', `Backed up to ${name}.`);
      const made: BackupEntry | undefined = (await folder.list()).find(
        (entry: BackupEntry): boolean => entry.name === name,
      );
      if (made === undefined) {
        throw new BackupError('The backup was made but is not in the folder.');
      }
      return made;
    } catch (error: unknown) {
      await folder.discard(temporary);
      await this.recordFailure(error);
      throw error;
    }
  }

  private async recordFailure(error: unknown): Promise<void> {
    const message: string =
      error instanceof BackupError
        ? error.message
        : 'Orbit could not write to the backup folder. Check that it is there, has space, and can be written to.';
    this.logger.error('backup', 'A backup failed.', error);
    const failures: number = this.config.failuresInARow + 1;
    await this.save({
      ...this.config,
      lastFailedAt: this.now().toISOString(),
      lastError: message,
      failuresInARow: failures,
    });
    if (failures === alertAfter) {
      this.alerts.failing(message);
    }
  }

  private async save(config: BackupConfig): Promise<void> {
    this.config = config;
    try {
      await this.configFile.write(config);
    } catch (error: unknown) {
      this.logger.error('backup', 'Could not save the backup settings.', error);
    }
    await this.announce();
  }

  private async announce(): Promise<void> {
    if (this.listeners.size === 0) {
      return;
    }
    const overview: BackupOverview = await this.overview();
    for (const listener of this.listeners) {
      listener(overview);
    }
  }

  private timeOf(iso: string | undefined): number {
    const time: number = iso === undefined ? Number.NaN : Date.parse(iso);
    return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time;
  }
}

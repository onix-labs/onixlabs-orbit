import { BackupReason } from '@shared/backup/backup-reason';

import type { EventPublisher } from '../ipc/event-publisher';
import type { IpcRegistry } from '../ipc/ipc-registry';
import type { AppLogger } from '../logging/app-logger';
import type { Database } from '../storage/database';
import type { Migration } from '../storage/migration';
import type { SqliteRow } from '../storage/sqlite-row';
import { BackupConfigFile } from './backup-config-file';
import { BackupFolder } from './backup-folder';
import type { BackupConfig } from './backup-config';
import { BackupHandlers } from './backup-handlers';
import { BackupScheduler } from './backup-scheduler';
import { BackupService } from './backup-service';
import type { DataPaths } from './data-paths';
import { DatabaseRestorer } from './database-restorer';
import { ElectronAppRestarter } from './electron-app-restarter';
import { ElectronBackupAlerts } from './electron-backup-alerts';
import { ElectronBackupFolderDialogs } from './electron-backup-folder-dialogs';
import { ElectronRecoveryPrompt } from './electron-recovery-prompt';
import { PendingRestoreFile } from './pending-restore-file';
import { RecoveryAnswer } from './recovery-answer';
import type { RecoveryPrompt } from './recovery-prompt';
import { ScriptedRecoveryPrompt } from './scripted-recovery-prompt';
import { SqliteFileInspector } from './sqlite-file-inspector';
import { StartupRecovery } from './startup-recovery';

/**
 * Keeps Orbit's one database safe, wired into start-up: before it opens (a restore the user asked
 * for, and a look at whether SQLite can read it), before its layout changes (a backup), and while
 * Orbit runs (scheduled backups and Settings › Backup).
 */
export class DataSafety {
  private readonly inspector: SqliteFileInspector = new SqliteFileInspector();
  private readonly configFile: BackupConfigFile;
  private readonly pending: PendingRestoreFile;
  private scheduler: BackupScheduler | undefined = undefined;

  /**
   * @param paths Where the data is.
   * @param logger The log.
   * @param isTestRun Whether this is an unpackaged run with a test data folder (the end-to-end tests).
   */
  public constructor(
    private readonly paths: DataPaths,
    private readonly logger: AppLogger,
    private readonly isTestRun: boolean,
  ) {
    this.configFile = new BackupConfigFile(paths.configPath);
    this.pending = new PendingRestoreFile(paths.pendingRestorePath);
  }

  /**
   * Runs before the database opens.
   * @returns Returns `false` when the user chose to quit rather than restore.
   */
  public async prepare(): Promise<boolean> {
    const config: BackupConfig = this.configFile.read();
    const folder: BackupFolder = new BackupFolder(
      config.folder ?? this.paths.defaultBackupFolder,
      config.folderRealPath,
    );
    const recovery: StartupRecovery = new StartupRecovery(
      this.paths,
      this.inspector,
      new DatabaseRestorer(this.paths, this.inspector, (): Date => new Date()),
      this.pending,
      this.recoveryPrompt(),
      this.logger,
    );
    return recovery.prepare(folder);
  }

  /**
   * Starts backing up, and backs up first when migrations are about to change an existing
   * database's layout.
   * @param database The open database, not yet migrated.
   * @param migrations Every migration.
   * @returns Returns the service, for Settings › Backup.
   */
  public async start(database: Database, migrations: ReadonlyArray<Migration>): Promise<BackupService> {
    const service: BackupService = new BackupService(
      database,
      this.paths,
      this.configFile,
      this.inspector,
      this.pending,
      new ElectronAppRestarter(this.isTestRun),
      new ElectronBackupAlerts(),
      this.logger,
      (): Date => new Date(),
    );
    if (await this.isUpgrading(database, migrations)) {
      try {
        await service.backUp(BackupReason.BeforeUpgrade);
      } catch (error: unknown) {
        this.logger.warn('backup', 'Could not back up before upgrading the database.', error);
      }
    }
    this.scheduler = new BackupScheduler(service);
    this.scheduler.start();
    return service;
  }

  /** Answers Settings › Backup. */
  public register(service: BackupService, ipc: IpcRegistry, events: EventPublisher): void {
    new BackupHandlers(service, new ElectronBackupFolderDialogs(), events).register(ipc);
  }

  private async isUpgrading(database: Database, migrations: ReadonlyArray<Migration>): Promise<boolean> {
    const tables: ReadonlyArray<SqliteRow> = await database.query(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'schema_migrations'",
      [],
    );
    if (tables.length === 0) {
      return false;
    }
    const rows: ReadonlyArray<SqliteRow> = await database.query('SELECT version FROM schema_migrations', []);
    const applied: Set<number> = new Set<number>(rows.map((row: SqliteRow): number => Number(row['version'])));
    return migrations.some((migration: Migration): boolean => !applied.has(migration.version));
  }

  // The end-to-end tests can't press a native message box's buttons, so an unpackaged test run
  // may answer it ahead with ORBIT_RECOVERY_ANSWER.
  private recoveryPrompt(): RecoveryPrompt {
    const answer: string | undefined = process.env['ORBIT_RECOVERY_ANSWER'];
    const scripted: RecoveryAnswer | undefined = Object.values(RecoveryAnswer).find(
      (candidate: RecoveryAnswer): boolean => candidate === answer,
    );
    return this.isTestRun && scripted !== undefined
      ? new ScriptedRecoveryPrompt(scripted)
      : new ElectronRecoveryPrompt();
  }
}

import type { BackupEntry } from '@shared/backup/backup-entry';
import { BackupFrequency } from '@shared/backup/backup-frequency';
import type { BackupOverview } from '@shared/backup/backup-overview';
import type { BackupOverviewListener } from '@shared/backup/backup-overview-listener';
import { BackupReason } from '@shared/backup/backup-reason';
import type { BackupSettingsUpdate } from '@shared/backup/backup-settings-update';
import type { BackupStatus } from '@shared/backup/backup-status';
import { DatabaseHealth } from '@shared/backup/database-health';
import type { RestoreBackupRequest } from '@shared/backup/restore-backup-request';
import type { BackupApi } from '@shared/ipc/backup-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

/**
 * In-memory backups for {@link PreviewOrbitBridge}: "Back up now" adds one to the list, restoring
 * records the name. Tests set {@link status} to show failures.
 */
export class PreviewBackup implements BackupApi {
  public readonly restored: Array<string> = [];
  public status: BackupStatus = {
    lastSucceededAt: undefined,
    lastFailedAt: undefined,
    lastError: undefined,
    failuresInARow: 0,
    isRunning: false,
    databaseHealth: DatabaseHealth.Healthy,
  };

  private overview: BackupOverview = {
    settings: {
      folder: '/Users/preview/Orbit/Backups',
      isDefaultFolder: true,
      frequency: BackupFrequency.Daily,
      keep: 10,
    },
    status: this.status,
    backups: [],
  };
  private readonly listeners: Set<BackupOverviewListener> = new Set<BackupOverviewListener>();

  public async getOverview(): Promise<BackupOverview> {
    return Promise.resolve({ ...this.overview, status: this.status });
  }

  public async updateSettings(update: BackupSettingsUpdate): Promise<BackupOverview> {
    return this.change({
      ...this.overview,
      settings: {
        ...this.overview.settings,
        frequency: update.frequency ?? this.overview.settings.frequency,
        keep: update.keep ?? this.overview.settings.keep,
      },
    });
  }

  public async chooseFolder(): Promise<BackupOverview> {
    return this.change({
      ...this.overview,
      settings: { ...this.overview.settings, folder: '/Users/preview/iCloud Drive/Orbit', isDefaultFolder: false },
    });
  }

  public async useDefaultFolder(): Promise<BackupOverview> {
    return this.change({
      ...this.overview,
      settings: { ...this.overview.settings, folder: '/Users/preview/Orbit/Backups', isDefaultFolder: true },
    });
  }

  public async backUpNow(): Promise<BackupOverview> {
    const now: Date = new Date();
    const entry: BackupEntry = {
      name: `orbit-backup-${now.toISOString().replace(/[:.]/g, '-')}-manual.sqlite`,
      createdAt: now.toISOString(),
      reason: BackupReason.Manual,
      size: 4096,
    };
    this.status = { ...this.status, lastSucceededAt: entry.createdAt, lastError: undefined, failuresInARow: 0 };
    return this.change({ ...this.overview, backups: [entry, ...this.overview.backups] });
  }

  public async restore(request: RestoreBackupRequest): Promise<boolean> {
    this.restored.push(request.name);
    return Promise.resolve(true);
  }

  public async showFolder(): Promise<void> {
    await Promise.resolve();
  }

  public onChanged(listener: BackupOverviewListener): Unsubscribe {
    this.listeners.add(listener);
    return (): void => {
      this.listeners.delete(listener);
    };
  }

  private async change(overview: BackupOverview): Promise<BackupOverview> {
    this.overview = { ...overview, status: this.status };
    for (const listener of this.listeners) {
      listener(this.overview);
    }
    return Promise.resolve(this.overview);
  }
}

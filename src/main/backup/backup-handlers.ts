import type { BackupOverview } from '@shared/backup/backup-overview';
import { BackupReason } from '@shared/backup/backup-reason';
import type { BackupSettingsUpdate } from '@shared/backup/backup-settings-update';
import type { RestoreBackupRequest } from '@shared/backup/restore-backup-request';
import { backUpNowContract } from '@shared/ipc/contracts/back-up-now-contract';
import { backupChangedContract } from '@shared/ipc/contracts/backup-changed-contract';
import { chooseBackupFolderContract } from '@shared/ipc/contracts/choose-backup-folder-contract';
import { getBackupOverviewContract } from '@shared/ipc/contracts/get-backup-overview-contract';
import { restoreBackupContract } from '@shared/ipc/contracts/restore-backup-contract';
import { showBackupFolderContract } from '@shared/ipc/contracts/show-backup-folder-contract';
import { updateBackupSettingsContract } from '@shared/ipc/contracts/update-backup-settings-contract';
import { useDefaultBackupFolderContract } from '@shared/ipc/contracts/use-default-backup-folder-contract';

import type { EventPublisher } from '../ipc/event-publisher';
import type { IpcRegistry } from '../ipc/ipc-registry';
import type { BackupFolderDialogs } from './backup-folder-dialogs';
import type { BackupService } from './backup-service';

/**
 * Answers Settings › Backup, and tells every window when anything about backups changes.
 */
export class BackupHandlers {
  public constructor(
    private readonly service: BackupService,
    private readonly dialogs: BackupFolderDialogs,
    private readonly events: EventPublisher,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(getBackupOverviewContract, async (): Promise<BackupOverview> => this.service.overview());
    registry.handle(updateBackupSettingsContract, async (update: BackupSettingsUpdate): Promise<BackupOverview> =>
      this.service.update(update),
    );
    registry.handle(chooseBackupFolderContract, async (): Promise<BackupOverview> => this.chooseFolder());
    registry.handle(useDefaultBackupFolderContract, async (): Promise<BackupOverview> =>
      this.service.useDefaultFolder(),
    );
    registry.handle(backUpNowContract, async (): Promise<BackupOverview> => this.backUpNow());
    registry.handle(restoreBackupContract, async (request: RestoreBackupRequest): Promise<boolean> =>
      this.service.restore(request.name),
    );
    registry.handle(showBackupFolderContract, async (): Promise<undefined> => {
      await this.dialogs.show(this.service.folder.path);
      return undefined;
    });
    this.service.onChanged((overview: BackupOverview): void => {
      this.events.publish(backupChangedContract, overview);
    });
  }

  private async chooseFolder(): Promise<BackupOverview> {
    const folder: string | undefined = await this.dialogs.pick(this.service.folder.path);
    return folder === undefined ? this.service.overview() : this.service.useFolder(folder);
  }

  private async backUpNow(): Promise<BackupOverview> {
    try {
      await this.service.backUp(BackupReason.Manual);
    } catch {
      // The overview's status says what went wrong.
    }
    return this.service.overview();
  }
}

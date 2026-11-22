import type { BackupOverview } from '@shared/backup/backup-overview';
import type { BackupOverviewListener } from '@shared/backup/backup-overview-listener';
import type { BackupSettingsUpdate } from '@shared/backup/backup-settings-update';
import type { RestoreBackupRequest } from '@shared/backup/restore-backup-request';
import type { BackupApi } from '@shared/ipc/backup-api';
import { backUpNowContract } from '@shared/ipc/contracts/back-up-now-contract';
import { backupChangedContract } from '@shared/ipc/contracts/backup-changed-contract';
import { chooseBackupFolderContract } from '@shared/ipc/contracts/choose-backup-folder-contract';
import { getBackupOverviewContract } from '@shared/ipc/contracts/get-backup-overview-contract';
import { restoreBackupContract } from '@shared/ipc/contracts/restore-backup-contract';
import { showBackupFolderContract } from '@shared/ipc/contracts/show-backup-folder-contract';
import { updateBackupSettingsContract } from '@shared/ipc/contracts/update-backup-settings-contract';
import { useDefaultBackupFolderContract } from '@shared/ipc/contracts/use-default-backup-folder-contract';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the backup part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createBackupApi(port: IpcRendererPort): BackupApi {
  const getOverview: Invoker<undefined, BackupOverview> = createInvoker(port, getBackupOverviewContract);
  const updateSettings: Invoker<BackupSettingsUpdate, BackupOverview> = createInvoker(
    port,
    updateBackupSettingsContract,
  );
  const chooseFolder: Invoker<undefined, BackupOverview> = createInvoker(port, chooseBackupFolderContract);
  const useDefaultFolder: Invoker<undefined, BackupOverview> = createInvoker(port, useDefaultBackupFolderContract);
  const backUpNow: Invoker<undefined, BackupOverview> = createInvoker(port, backUpNowContract);
  const restore: Invoker<RestoreBackupRequest, boolean> = createInvoker(port, restoreBackupContract);
  const showFolder: Invoker<undefined, undefined> = createInvoker(port, showBackupFolderContract);
  const onChanged: Subscriber<BackupOverview> = createSubscriber(port, backupChangedContract);
  return {
    getOverview: async (): Promise<BackupOverview> => getOverview(undefined),
    updateSettings: async (update: BackupSettingsUpdate): Promise<BackupOverview> => updateSettings(update),
    chooseFolder: async (): Promise<BackupOverview> => chooseFolder(undefined),
    useDefaultFolder: async (): Promise<BackupOverview> => useDefaultFolder(undefined),
    backUpNow: async (): Promise<BackupOverview> => backUpNow(undefined),
    restore: async (request: RestoreBackupRequest): Promise<boolean> => restore(request),
    showFolder: async (): Promise<void> => showFolder(undefined),
    onChanged: (listener: BackupOverviewListener): Unsubscribe => onChanged(listener),
  };
}

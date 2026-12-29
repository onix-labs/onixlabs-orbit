import * as z from 'zod';

import type { RestoreBackupRequest } from '../../backup/restore-backup-request';
import { restoreBackupRequestSchema } from '../../backup/restore-backup-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Restores a backup, which restarts Orbit; what is there now is kept as a "before restore" backup.
 * Answers `false`, changing nothing, when the backup is missing or damaged.
 */
export const restoreBackupContract: InvokeContract<RestoreBackupRequest, boolean> = {
  channel: IpcChannel.BackupRestore,
  request: restoreBackupRequestSchema,
  response: z.boolean(),
};

import * as z from 'zod';
import type { ZodType } from 'zod';

import { backupNamePattern } from './backup-name-pattern';
import type { RestoreBackupRequest } from './restore-backup-request';

/**
 * Checks a {@link RestoreBackupRequest}: only a name Orbit gives its backups, so a window can never
 * name a path (`../`, a folder, some other file) to restore from.
 */
export const restoreBackupRequestSchema: ZodType<RestoreBackupRequest> = z.strictObject({
  name: z.string().max(80).regex(backupNamePattern),
});

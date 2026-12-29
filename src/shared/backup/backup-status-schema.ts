import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BackupStatus } from './backup-status';
import { DatabaseHealth } from './database-health';

/**
 * Checks a {@link BackupStatus}.
 */
export const backupStatusSchema: ZodType<BackupStatus> = z.object({
  lastSucceededAt: z.union([z.string(), z.undefined()]),
  lastFailedAt: z.union([z.string(), z.undefined()]),
  lastError: z.union([z.string(), z.undefined()]),
  failuresInARow: z.number().int().nonnegative(),
  isRunning: z.boolean(),
  databaseHealth: z.enum(DatabaseHealth),
});

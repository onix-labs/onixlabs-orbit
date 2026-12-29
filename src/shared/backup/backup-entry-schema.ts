import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BackupEntry } from './backup-entry';
import { backupNamePattern } from './backup-name-pattern';
import { BackupReason } from './backup-reason';

/**
 * Checks a {@link BackupEntry}.
 */
export const backupEntrySchema: ZodType<BackupEntry> = z.object({
  name: z.string().regex(backupNamePattern),
  createdAt: z.string(),
  reason: z.enum(BackupReason),
  size: z.number().int().nonnegative(),
});

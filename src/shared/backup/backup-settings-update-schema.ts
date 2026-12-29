import * as z from 'zod';
import type { ZodType } from 'zod';

import { BackupFrequency } from './backup-frequency';
import { backupLimits } from './backup-limits';
import type { BackupSettingsUpdate } from './backup-settings-update';

/**
 * Checks a {@link BackupSettingsUpdate}. Unknown keys, such as `folder`, are refused.
 */
export const backupSettingsUpdateSchema: ZodType<BackupSettingsUpdate> = z.strictObject({
  frequency: z.enum(BackupFrequency).optional(),
  keep: z
    .number()
    .int()
    .refine((keep: number): boolean => backupLimits.keepChoices.includes(keep))
    .optional(),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import { BackupFrequency } from './backup-frequency';
import { backupLimits } from './backup-limits';
import type { BackupSettings } from './backup-settings';

/**
 * Checks a complete {@link BackupSettings}.
 */
export const backupSettingsSchema: ZodType<BackupSettings> = z.object({
  folder: z.string().min(1),
  isDefaultFolder: z.boolean(),
  frequency: z.enum(BackupFrequency),
  keep: z
    .number()
    .int()
    .refine((keep: number): boolean => backupLimits.keepChoices.includes(keep)),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import { backupEntrySchema } from './backup-entry-schema';
import type { BackupOverview } from './backup-overview';
import { backupSettingsSchema } from './backup-settings-schema';
import { backupStatusSchema } from './backup-status-schema';

/**
 * Checks a {@link BackupOverview}.
 */
export const backupOverviewSchema: ZodType<BackupOverview> = z.object({
  settings: backupSettingsSchema,
  status: backupStatusSchema,
  backups: z.array(backupEntrySchema),
});

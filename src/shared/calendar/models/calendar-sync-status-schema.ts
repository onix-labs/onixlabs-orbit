import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CalendarSyncStatus } from './calendar-sync-status';

/**
 * Checks a {@link CalendarSyncStatus}.
 */
export const calendarSyncStatusSchema: ZodType<CalendarSyncStatus> = z.strictObject({
  accountsAvailable: z.boolean(),
  connectedAccounts: z.int().min(0),
  isSyncing: z.boolean(),
  lastSyncedAt: z.string().max(40).optional(),
  message: z.string().max(500).optional(),
});

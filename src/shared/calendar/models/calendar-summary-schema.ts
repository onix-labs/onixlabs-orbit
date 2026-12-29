import * as z from 'zod';
import type { ZodType } from 'zod';

import { isAccountId } from '../../accounts/is-account-id';
import type { AccountId } from '../../accounts/account-id';
import { CalendarColor } from './calendar-color';
import { calendarIdSchema } from './calendar-id-schema';
import { CalendarSourceKind } from './calendar-source-kind';
import type { CalendarSummary } from './calendar-summary';
import { eventCategorySchema } from './event-category-schema';

/**
 * Checks a {@link CalendarSummary}.
 */
export const calendarSummarySchema: ZodType<CalendarSummary> = z.strictObject({
  id: calendarIdSchema,
  name: z.string().max(200),
  color: z.enum(CalendarColor),
  source: z.enum(CalendarSourceKind),
  accountId: z.custom<AccountId>(isAccountId).optional(),
  accountLabel: z.string().max(2048),
  isVisible: z.boolean(),
  isReadOnly: z.boolean(),
  lastSyncedAt: z.string().max(40).optional(),
  syncError: z.string().max(500).optional(),
  categories: z.array(eventCategorySchema).max(500).optional(),
});

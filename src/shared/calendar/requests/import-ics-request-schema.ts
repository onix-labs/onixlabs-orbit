import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarIdSchema } from '../models/calendar-id-schema';
import type { ImportIcsRequest } from './import-ics-request';

/**
 * Checks an {@link ImportIcsRequest}.
 */
export const importIcsRequestSchema: ZodType<ImportIcsRequest> = z.strictObject({
  calendarId: calendarIdSchema,
  text: z.string().min(1).max(10_000_000),
});

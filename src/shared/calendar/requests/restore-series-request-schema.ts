import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarEventIdSchema } from '../models/calendar-event-id-schema';
import type { RestoreSeriesRequest } from './restore-series-request';

/**
 * Checks a {@link RestoreSeriesRequest}.
 */
export const restoreSeriesRequestSchema: ZodType<RestoreSeriesRequest> = z.strictObject({
  keptId: z.string().min(1).max(200),
  madeEventId: calendarEventIdSchema.optional(),
});

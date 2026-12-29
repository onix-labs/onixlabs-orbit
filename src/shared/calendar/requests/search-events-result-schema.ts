import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarOccurrenceSchema } from '../models/calendar-occurrence-schema';
import type { SearchEventsResult } from './search-events-result';

/**
 * Checks a {@link SearchEventsResult}.
 */
export const searchEventsResultSchema: ZodType<SearchEventsResult> = z.strictObject({
  upcoming: z.array(calendarOccurrenceSchema).max(1_000),
  past: z.array(calendarOccurrenceSchema).max(1_000),
});

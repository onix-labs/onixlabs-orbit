import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CalendarChange } from './calendar-change';

/**
 * Checks a {@link CalendarChange}.
 */
export const calendarChangeSchema: ZodType<CalendarChange> = z.strictObject({ reason: z.string().max(200) });

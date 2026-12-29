import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarIdSchema } from '../models/calendar-id-schema';
import type { CalendarRequest } from './calendar-request';

/**
 * Checks a {@link CalendarRequest}.
 */
export const calendarRequestSchema: ZodType<CalendarRequest> = z.strictObject({ calendarId: calendarIdSchema });

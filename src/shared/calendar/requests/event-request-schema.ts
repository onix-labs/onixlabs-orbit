import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarEventIdSchema } from '../models/calendar-event-id-schema';
import type { EventRequest } from './event-request';

/**
 * Checks an {@link EventRequest}.
 */
export const eventRequestSchema: ZodType<EventRequest> = z.strictObject({ eventId: calendarEventIdSchema });

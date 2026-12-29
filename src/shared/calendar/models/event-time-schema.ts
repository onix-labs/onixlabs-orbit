import * as z from 'zod';
import type { ZodType } from 'zod';

import { isEventTimeText } from './is-event-time-text';

/**
 * Checks an event time: an ISO instant, or `YYYY-MM-DD` for an all-day event.
 */
export const eventTimeSchema: ZodType<string> = z
  .string()
  .max(40)
  .refine(isEventTimeText, { message: 'Not an event time.' });

import * as z from 'zod';
import type { ZodType } from 'zod';

import { CalendarColor } from '../models/calendar-color';
import type { SubscribeRequest } from './subscribe-request';

/**
 * Checks a {@link SubscribeRequest}.
 */
export const subscribeRequestSchema: ZodType<SubscribeRequest> = z.strictObject({
  url: z
    .string()
    .trim()
    .max(4096)
    .regex(/^(https|webcals?):\/\//i, { message: 'Use a webcal or https address.' }),
  name: z.string().trim().max(200),
  color: z.enum(CalendarColor),
});

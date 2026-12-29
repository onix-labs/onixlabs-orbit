import * as z from 'zod';
import type { ZodType } from 'zod';

import type { PrintCalendarRequest } from './print-calendar-request';

/**
 * Checks a {@link PrintCalendarRequest}.
 */
export const printCalendarRequestSchema: ZodType<PrintCalendarRequest> = z.strictObject({
  html: z.string().max(10 * 1024 * 1024),
  title: z.string().max(4096),
});

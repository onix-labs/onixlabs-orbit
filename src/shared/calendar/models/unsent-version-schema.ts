import * as z from 'zod';
import type { ZodType } from 'zod';

import { eventTimeSchema } from './event-time-schema';
import type { UnsentVersion } from './unsent-version';

/**
 * Checks an {@link UnsentVersion}.
 */
export const unsentVersionSchema: ZodType<UnsentVersion> = z.strictObject({
  title: z.string().max(1024),
  start: eventTimeSchema,
  end: eventTimeSchema,
  isAllDay: z.boolean(),
  location: z.string().max(2048),
});

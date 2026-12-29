import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GoogleAttendeeDto } from './google-attendee-dto';

/**
 * Checks a {@link GoogleAttendeeDto}. Loose, so a guest list written back keeps the fields Orbit
 * does not read.
 */
export const googleAttendeeDtoSchema: ZodType<GoogleAttendeeDto> = z.looseObject({
  email: z.string().max(320).nullish(),
  displayName: z.string().max(1024).nullish(),
  responseStatus: z.string().max(32).nullish(),
  optional: z.boolean().nullish(),
  self: z.boolean().nullish(),
  resource: z.boolean().nullish(),
  organizer: z.boolean().nullish(),
  comment: z.string().max(10_000).nullish(),
});

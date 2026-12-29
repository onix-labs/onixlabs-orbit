import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AttendeeDraft } from './attendee-draft';

/**
 * Checks an {@link AttendeeDraft}.
 */
export const attendeeDraftSchema: ZodType<AttendeeDraft> = z.strictObject({
  email: z.email().max(320),
  name: z.string().max(200),
  isOptional: z.boolean(),
});

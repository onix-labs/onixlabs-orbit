import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CancelScheduledRequest } from './cancel-scheduled-request';
import { scheduledMailIdSchema } from './scheduled-mail-id-schema';

/**
 * Checks a {@link CancelScheduledRequest}.
 */
export const cancelScheduledRequestSchema: ZodType<CancelScheduledRequest> = z.strictObject({
  id: scheduledMailIdSchema,
  keepAsDraft: z.boolean(),
});

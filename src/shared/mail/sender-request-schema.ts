import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SenderRequest } from './sender-request';

/**
 * Checks a {@link SenderRequest}.
 */
export const senderRequestSchema: ZodType<SenderRequest> = z.strictObject({
  address: z.string().trim().toLowerCase().min(3).max(320),
});

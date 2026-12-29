import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AttachmentProgress } from './attachment-progress';
import { transferIdSchema } from './transfer-id-schema';

/**
 * Checks an {@link AttachmentProgress}.
 */
export const attachmentProgressSchema: ZodType<AttachmentProgress> = z.strictObject({
  transferId: transferIdSchema,
  received: z.int().nonnegative(),
  total: z.int().nonnegative(),
});

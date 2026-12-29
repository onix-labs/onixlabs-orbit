import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AttachmentUsage } from './attachment-usage';

/**
 * Checks an {@link AttachmentUsage}.
 */
export const attachmentUsageSchema: ZodType<AttachmentUsage> = z.strictObject({
  files: z.number().int().nonnegative(),
  bytes: z.number().int().nonnegative(),
});

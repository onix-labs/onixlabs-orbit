import * as z from 'zod';
import type { ZodType } from 'zod';

import { attachmentIdSchema } from './attachment-id-schema';
import type { Attachment } from './attachment';

/**
 * Checks an {@link Attachment}.
 */
export const attachmentSchema: ZodType<Attachment> = z.object({
  id: attachmentIdSchema,
  fileName: z.string(),
  mediaType: z.string(),
  size: z.number().int().nonnegative(),
});

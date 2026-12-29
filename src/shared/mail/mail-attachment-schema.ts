import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailAttachment } from './mail-attachment';
import { mailAttachmentIdSchema } from './mail-attachment-id-schema';

/**
 * Checks a {@link MailAttachment}.
 */
export const mailAttachmentSchema: ZodType<MailAttachment> = z.object({
  id: mailAttachmentIdSchema,
  name: z.string().max(1024),
  contentType: z.string().max(256),
  size: z.int().nonnegative(),
  isInline: z.boolean(),
  contentId: z.string().max(256).optional(),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import { attachmentRequestSchema } from './attachment-request-schema';
import type { OpenAttachmentRequest } from './open-attachment-request';

/**
 * Checks an {@link OpenAttachmentRequest}.
 */
export const openAttachmentRequestSchema: ZodType<OpenAttachmentRequest> = z.strictObject({
  attachment: attachmentRequestSchema,
  isConfirmed: z.boolean(),
});

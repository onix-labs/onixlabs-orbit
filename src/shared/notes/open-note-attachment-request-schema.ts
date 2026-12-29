import * as z from 'zod';
import type { ZodType } from 'zod';

import { attachmentIdSchema } from './attachment-id-schema';
import type { OpenNoteAttachmentRequest } from './open-note-attachment-request';

/**
 * Checks an {@link OpenNoteAttachmentRequest}.
 */
export const openNoteAttachmentRequestSchema: ZodType<OpenNoteAttachmentRequest> = z.strictObject({
  id: attachmentIdSchema,
  isConfirmed: z.boolean(),
});

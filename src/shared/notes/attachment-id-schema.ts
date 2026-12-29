import * as z from 'zod';
import type { ZodType } from 'zod';

import { isAttachmentId } from './is-attachment-id';
import type { AttachmentId } from './attachment-id';

/**
 * Checks a {@link AttachmentId}.
 */
export const attachmentIdSchema: ZodType<AttachmentId> = z.custom<AttachmentId>(isAttachmentId, {
  message: 'Not an attachment id.',
});

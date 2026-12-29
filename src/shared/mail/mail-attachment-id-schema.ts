import * as z from 'zod';
import type { ZodType } from 'zod';

import { isMailAttachmentId } from './is-mail-attachment-id';
import type { MailAttachmentId } from './mail-attachment-id';

/**
 * Checks a {@link MailAttachmentId}.
 */
export const mailAttachmentIdSchema: ZodType<MailAttachmentId> = z.custom<MailAttachmentId>(isMailAttachmentId, {
  message: 'Not an attachment id.',
});

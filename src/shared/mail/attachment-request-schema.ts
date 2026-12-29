import { transferIdSchema } from './transfer-id-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import type { AttachmentRequest } from './attachment-request';
import { mailAttachmentIdSchema } from './mail-attachment-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';

/**
 * Checks an {@link AttachmentRequest}.
 */
export const attachmentRequestSchema: ZodType<AttachmentRequest> = z.strictObject({
  accountId: accountIdSchema,
  messageId: mailMessageIdSchema,
  attachmentId: mailAttachmentIdSchema,
  transferId: transferIdSchema.optional(),
});

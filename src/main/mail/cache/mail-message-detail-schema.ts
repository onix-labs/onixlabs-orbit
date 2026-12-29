import { mailUnsubscribeSchema } from '@shared/mail/mail-unsubscribe-schema';
import { mailAddressSchema } from '@shared/mail/mail-address-schema';
import { mailAttachmentSchema } from '@shared/mail/mail-attachment-schema';
import { mailBodySchema } from '@shared/mail/mail-body-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailMessageDetail } from './mail-message-detail';

/**
 * Checks a {@link MailMessageDetail} read back from the cache.
 */
export const mailMessageDetailSchema: ZodType<MailMessageDetail> = z.object({
  cc: z.array(mailAddressSchema),
  replyTo: z.array(mailAddressSchema),
  body: mailBodySchema,
  attachments: z.array(mailAttachmentSchema),
  meetingLinks: z.array(z.string()),
  invitationUid: z.string().optional(),
  unsubscribe: mailUnsubscribeSchema.optional(),
});

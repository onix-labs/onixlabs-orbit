import { mailUnsubscribeSchema } from './mail-unsubscribe-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { mailAddressSchema } from './mail-address-schema';
import { mailAttachmentSchema } from './mail-attachment-schema';
import { mailBodySchema } from './mail-body-schema';
import { mailFolderIdSchema } from './mail-folder-id-schema';
import type { MailMessage } from './mail-message';
import { mailMessageIdSchema } from './mail-message-id-schema';
import { mailThreadIdSchema } from './mail-thread-id-schema';

/**
 * Checks a {@link MailMessage}.
 */
export const mailMessageSchema: ZodType<MailMessage> = z.object({
  accountId: accountIdSchema,
  id: mailMessageIdSchema,
  folderId: mailFolderIdSchema,
  threadId: mailThreadIdSchema,
  from: mailAddressSchema,
  to: z.array(mailAddressSchema).max(1000),
  cc: z.array(mailAddressSchema).max(1000),
  replyTo: z.array(mailAddressSchema).max(100),
  subject: z.string().max(4096),
  preview: z.string().max(4096),
  receivedAt: z.iso.datetime({ offset: true }),
  isRead: z.boolean(),
  isFlagged: z.boolean(),
  hasAttachments: z.boolean(),
  body: mailBodySchema,
  attachments: z.array(mailAttachmentSchema).max(500),
  meetingLinks: z.array(z.url()).max(50),
  invitationUid: z.union([z.string().max(1024), z.undefined()]),
  remoteImagesAllowed: z.boolean(),
  labelIds: z.array(mailFolderIdSchema).max(200).optional(),
  unsubscribe: mailUnsubscribeSchema.optional(),
});

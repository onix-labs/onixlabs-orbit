import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { mailAddressSchema } from './mail-address-schema';
import { MailCategory } from './mail-category';
import { mailFolderIdSchema } from './mail-folder-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';
import type { MailMessageSummary } from './mail-message-summary';
import { mailThreadIdSchema } from './mail-thread-id-schema';

/**
 * Checks a {@link MailMessageSummary}.
 */
export const mailMessageSummarySchema: ZodType<MailMessageSummary> = z.object({
  accountId: accountIdSchema,
  id: mailMessageIdSchema,
  folderId: mailFolderIdSchema,
  threadId: mailThreadIdSchema,
  from: mailAddressSchema,
  to: z.array(mailAddressSchema).max(1000),
  subject: z.string().max(4096),
  preview: z.string().max(4096),
  receivedAt: z.iso.datetime({ offset: true }),
  isRead: z.boolean(),
  isFlagged: z.boolean(),
  hasAttachments: z.boolean(),
  category: z.enum(MailCategory).optional(),
});

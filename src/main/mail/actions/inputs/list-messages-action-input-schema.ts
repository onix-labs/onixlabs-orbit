import { MailFolderRole } from '@shared/mail/mail-folder-role';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionAccountIdSchema } from './action-account-id-schema';
import type { ListMessagesActionInput } from './list-messages-action-input';

/**
 * Checks a {@link ListMessagesActionInput}.
 */
export const listMessagesActionInputSchema: ZodType<ListMessagesActionInput> = z.strictObject({
  accountId: actionAccountIdSchema.optional().describe('One account; every account when left out.'),
  folderRole: z.enum(MailFolderRole).default(MailFolderRole.Inbox).describe('Which folder, by what it is for.'),
  unreadOnly: z.boolean().default(false),
  limit: z.int().min(1).max(50).default(20),
});

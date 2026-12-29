import { MailFolderRole } from '@shared/mail/mail-folder-role';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionAccountIdSchema } from './action-account-id-schema';
import { actionMessageIdSchema } from './action-message-id-schema';
import type { MoveMessageActionInput } from './move-message-action-input';

/**
 * Checks a {@link MoveMessageActionInput}: one destination, by role or by id. Deleted is not a
 * destination; deleting is its own action, which the user always approves.
 */
export const moveMessageActionInputSchema: ZodType<MoveMessageActionInput> = z
  .strictObject({
    accountId: actionAccountIdSchema,
    messageId: actionMessageIdSchema,
    folderRole: z
      .enum([MailFolderRole.Inbox, MailFolderRole.Archive, MailFolderRole.Junk])
      .optional()
      .describe('Where to, by what the folder is for.'),
    folderId: z.string().min(1).max(1024).optional().describe('Where to, by folder id (for folders the user made).'),
  })
  .refine(
    (input: MoveMessageActionInput): boolean => (input.folderRole === undefined) !== (input.folderId === undefined),
    'Give either a folder role or a folder id.',
  );

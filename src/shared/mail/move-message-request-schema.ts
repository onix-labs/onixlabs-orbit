import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { mailFolderIdSchema } from './mail-folder-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';
import type { MoveMessageRequest } from './move-message-request';

/**
 * Checks a {@link MoveMessageRequest}.
 */
export const moveMessageRequestSchema: ZodType<MoveMessageRequest> = z.strictObject({
  accountId: accountIdSchema,
  messageId: mailMessageIdSchema,
  folderId: mailFolderIdSchema,
  fromFolderId: mailFolderIdSchema.optional(),
});

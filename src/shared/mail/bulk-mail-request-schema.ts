import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { BulkAction } from './bulk-action';
import type { BulkMailRequest } from './bulk-mail-request';
import { mailFolderIdSchema } from './mail-folder-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';

/**
 * Checks a {@link BulkMailRequest}: at most a thousand messages, and a folder for a move.
 */
export const bulkMailRequestSchema: ZodType<BulkMailRequest> = z
  .strictObject({
    accountId: accountIdSchema,
    messageIds: z.array(mailMessageIdSchema).min(1).max(1000),
    action: z.enum(BulkAction),
    folderId: mailFolderIdSchema.optional(),
    fromFolderId: mailFolderIdSchema.optional(),
  })
  .refine(
    (request: BulkMailRequest): boolean => request.action !== BulkAction.Move || request.folderId !== undefined,
    'A move names its folder.',
  );

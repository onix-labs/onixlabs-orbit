import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { mailFolderIdSchema } from './mail-folder-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';
import type { SetLabelRequest } from './set-label-request';

/**
 * Checks a {@link SetLabelRequest}.
 */
export const setLabelRequestSchema: ZodType<SetLabelRequest> = z.strictObject({
  accountId: accountIdSchema,
  messageId: mailMessageIdSchema,
  folderId: mailFolderIdSchema,
  isApplied: z.boolean(),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { mailFolderIdSchema } from './mail-folder-id-schema';
import type { MailFolderRef } from './mail-folder-ref';

/**
 * Checks a {@link MailFolderRef}.
 */
export const mailFolderRefSchema: ZodType<MailFolderRef> = z.strictObject({
  accountId: accountIdSchema,
  folderId: mailFolderIdSchema,
});

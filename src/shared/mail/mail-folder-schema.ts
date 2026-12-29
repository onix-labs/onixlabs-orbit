import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import type { MailFolder } from './mail-folder';
import { mailFolderIdSchema } from './mail-folder-id-schema';
import { MailFolderRole } from './mail-folder-role';

/**
 * Checks a {@link MailFolder}.
 */
export const mailFolderSchema: ZodType<MailFolder> = z.object({
  accountId: accountIdSchema,
  id: mailFolderIdSchema,
  name: z.string().max(512),
  role: z.enum(MailFolderRole),
  unreadCount: z.int().nonnegative(),
  totalCount: z.int().nonnegative(),
  parentId: mailFolderIdSchema.optional(),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import type { CreateFolderRequest } from './create-folder-request';
import { mailFolderIdSchema } from './mail-folder-id-schema';
import { mailFolderNameSchema } from './mail-folder-name-schema';

/**
 * Checks a {@link CreateFolderRequest}.
 */
export const createFolderRequestSchema: ZodType<CreateFolderRequest> = z.strictObject({
  accountId: accountIdSchema,
  name: mailFolderNameSchema,
  parentId: mailFolderIdSchema.optional(),
});

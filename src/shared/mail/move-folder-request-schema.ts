import * as z from 'zod';
import type { ZodType } from 'zod';

import { mailFolderIdSchema } from './mail-folder-id-schema';
import { mailFolderRefSchema } from './mail-folder-ref-schema';
import type { MoveFolderRequest } from './move-folder-request';

/**
 * Checks a {@link MoveFolderRequest}.
 */
export const moveFolderRequestSchema: ZodType<MoveFolderRequest> = z.strictObject({
  folder: mailFolderRefSchema,
  parentId: mailFolderIdSchema.optional(),
});

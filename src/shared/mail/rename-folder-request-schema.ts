import * as z from 'zod';
import type { ZodType } from 'zod';

import { mailFolderNameSchema } from './mail-folder-name-schema';
import { mailFolderRefSchema } from './mail-folder-ref-schema';
import type { RenameFolderRequest } from './rename-folder-request';

/**
 * Checks a {@link RenameFolderRequest}.
 */
export const renameFolderRequestSchema: ZodType<RenameFolderRequest> = z.strictObject({
  folder: mailFolderRefSchema,
  name: mailFolderNameSchema,
});

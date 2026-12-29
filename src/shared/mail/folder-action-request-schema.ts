import * as z from 'zod';
import type { ZodType } from 'zod';

import { FolderAction } from './folder-action';
import type { FolderActionRequest } from './folder-action-request';
import { mailFolderRefSchema } from './mail-folder-ref-schema';

/**
 * Checks a {@link FolderActionRequest}.
 */
export const folderActionRequestSchema: ZodType<FolderActionRequest> = z.strictObject({
  folder: mailFolderRefSchema,
  action: z.enum(FolderAction),
});

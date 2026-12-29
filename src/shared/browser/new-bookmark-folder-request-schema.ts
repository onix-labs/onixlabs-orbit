import * as z from 'zod';
import type { ZodType } from 'zod';

import type { NewBookmarkFolderRequest } from './new-bookmark-folder-request';

/**
 * Checks a {@link NewBookmarkFolderRequest}.
 */
export const newBookmarkFolderRequestSchema: ZodType<NewBookmarkFolderRequest> = z.strictObject({
  parentId: z.string().min(1).max(100),
  title: z.string().trim().min(1).max(2000),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import type { FolderRow } from './folder-row';

/**
 * Checks a {@link FolderRow}.
 */
export const folderRowSchema: ZodType<FolderRow> = z.object({
  accountId: z.string(),
  id: z.string(),
  name: z.string(),
  role: z.string(),
  unreadCount: z.number(),
  totalCount: z.number(),
  parentId: z.string().nullable(),
});

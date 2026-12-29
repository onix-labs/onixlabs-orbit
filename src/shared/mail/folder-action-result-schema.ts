import * as z from 'zod';
import type { ZodType } from 'zod';

import type { FolderActionResult } from './folder-action-result';

/**
 * Checks a {@link FolderActionResult}.
 */
export const folderActionResultSchema: ZodType<FolderActionResult> = z.strictObject({
  done: z.int().min(0),
  failed: z.int().min(0),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BulkMailResult } from './bulk-mail-result';
import { mailFolderIdSchema } from './mail-folder-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';

/**
 * Checks a {@link BulkMailResult}.
 */
export const bulkMailResultSchema: ZodType<BulkMailResult> = z.strictObject({
  moved: z.array(z.strictObject({ id: mailMessageIdSchema, fromFolderId: mailFolderIdSchema })).max(1000),
  failed: z.int().min(0).max(1000),
});

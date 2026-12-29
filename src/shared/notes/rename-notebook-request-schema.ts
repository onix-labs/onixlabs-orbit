import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteLimits } from './note-limits';
import { notebookIdSchema } from './notebook-id-schema';
import type { RenameNotebookRequest } from './rename-notebook-request';

/**
 * Checks a {@link RenameNotebookRequest}.
 */
export const renameNotebookRequestSchema: ZodType<RenameNotebookRequest> = z.strictObject({
  id: notebookIdSchema,
  name: z.string().trim().min(1).max(noteLimits.notebookNameLength),
});

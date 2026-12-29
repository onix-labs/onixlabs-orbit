import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CreateNotebookRequest } from './create-notebook-request';
import { noteLimits } from './note-limits';
import { notebookIdSchema } from './notebook-id-schema';

/**
 * Checks a {@link CreateNotebookRequest}.
 */
export const createNotebookRequestSchema: ZodType<CreateNotebookRequest> = z.strictObject({
  name: z.string().trim().min(1).max(noteLimits.notebookNameLength),
  parentId: notebookIdSchema.optional(),
});

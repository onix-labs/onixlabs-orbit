import * as z from 'zod';
import type { ZodType } from 'zod';

import type { Notebook } from './notebook';
import { notebookIdSchema } from './notebook-id-schema';

/**
 * Checks a {@link Notebook}.
 */
export const notebookSchema: ZodType<Notebook> = z.object({
  id: notebookIdSchema,
  parentId: z.union([notebookIdSchema, z.undefined()]),
  name: z.string(),
  noteCount: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

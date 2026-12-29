import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CreateNoteRequest } from './create-note-request';
import { noteLimits } from './note-limits';
import { notebookIdSchema } from './notebook-id-schema';

/**
 * Checks a {@link CreateNoteRequest}.
 */
export const createNoteRequestSchema: ZodType<CreateNoteRequest> = z.strictObject({
  notebookId: notebookIdSchema.optional(),
  title: z.string().max(noteLimits.titleLength).optional(),
  body: z.string().max(noteLimits.bodyLength).optional(),
  tags: z.array(z.string().max(noteLimits.tagLength)).max(noteLimits.tagCount).optional(),
});

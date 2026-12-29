import { noteLinkTargetSchema } from './note-link-target-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import { noteLimits } from './note-limits';
import { notebookIdSchema } from './notebook-id-schema';
import type { UpdateNoteRequest } from './update-note-request';

/**
 * Checks an {@link UpdateNoteRequest}.
 */
export const updateNoteRequestSchema: ZodType<UpdateNoteRequest> = z.strictObject({
  id: noteIdSchema,
  title: z.string().max(noteLimits.titleLength).optional(),
  body: z.string().max(noteLimits.bodyLength).optional(),
  tags: z.array(z.string().max(noteLimits.tagLength)).max(noteLimits.tagCount).optional(),
  notebookId: notebookIdSchema.optional(),
  isPinned: z.boolean().optional(),
  checkpoint: z.boolean().optional(),
  linkTargets: z.array(noteLinkTargetSchema).max(200).optional(),
});

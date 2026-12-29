import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ListNotesRequest } from './list-notes-request';
import { noteLimits } from './note-limits';
import { NoteScope } from './note-scope';
import { NoteSort } from './note-sort';
import { notebookIdSchema } from './notebook-id-schema';

/**
 * Checks a {@link ListNotesRequest}.
 */
export const listNotesRequestSchema: ZodType<ListNotesRequest> = z.strictObject({
  scope: z.enum(NoteScope),
  sort: z.enum(NoteSort),
  notebookId: notebookIdSchema.optional(),
  tag: z.string().max(noteLimits.tagLength).optional(),
  query: z.string().max(noteLimits.queryLength).optional(),
  limit: z.number().int().min(1).max(1000).optional(),
  offset: z.number().int().min(0).max(10_000_000).optional(),
});

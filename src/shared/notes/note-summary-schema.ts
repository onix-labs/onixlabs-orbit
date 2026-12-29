import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import { NoteState } from './note-state';
import type { NoteSummary } from './note-summary';
import { notebookIdSchema } from './notebook-id-schema';

/**
 * Checks a {@link NoteSummary}.
 */
export const noteSummarySchema: ZodType<NoteSummary> = z.object({
  id: noteIdSchema,
  notebookId: z.union([notebookIdSchema, z.undefined()]),
  title: z.string(),
  preview: z.string(),
  tags: z.array(z.string()),
  isPinned: z.boolean(),
  state: z.enum(NoteState),
  createdAt: z.string(),
  updatedAt: z.string(),
  trashedAt: z.union([z.string(), z.undefined()]),
  wordCount: z.number().int().nonnegative(),
});

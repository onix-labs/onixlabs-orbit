import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import { NoteState } from './note-state';
import type { Note } from './note';
import { notebookIdSchema } from './notebook-id-schema';

/**
 * Checks a {@link Note}.
 */
export const noteSchema: ZodType<Note> = z.object({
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
  customTitle: z.string(),
  body: z.string(),
});

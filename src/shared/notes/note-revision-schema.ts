import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import type { NoteRevision } from './note-revision';

/**
 * Checks a {@link NoteRevision}.
 */
export const noteRevisionSchema: ZodType<NoteRevision> = z.object({
  id: z.number().int().positive(),
  noteId: noteIdSchema,
  title: z.string(),
  createdAt: z.string(),
  wordCount: z.number().int().nonnegative(),
});

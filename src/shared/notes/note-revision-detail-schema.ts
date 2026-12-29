import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import type { NoteRevisionDetail } from './note-revision-detail';

/**
 * Checks a {@link NoteRevisionDetail}.
 */
export const noteRevisionDetailSchema: ZodType<NoteRevisionDetail> = z.object({
  id: z.number().int().positive(),
  noteId: noteIdSchema,
  title: z.string(),
  createdAt: z.string(),
  wordCount: z.number().int().nonnegative(),
  customTitle: z.string(),
  body: z.string(),
});

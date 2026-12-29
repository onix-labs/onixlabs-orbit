import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import type { NotesChanged } from './notes-changed';

/**
 * Checks a {@link NotesChanged}.
 */
export const notesChangedSchema: ZodType<NotesChanged> = z.object({
  noteId: z.union([noteIdSchema, z.undefined()]),
});

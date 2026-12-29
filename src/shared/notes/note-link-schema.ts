import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import type { NoteLink } from './note-link';

/**
 * Checks a {@link NoteLink}.
 */
export const noteLinkSchema: ZodType<NoteLink> = z.object({
  id: noteIdSchema,
  title: z.string(),
  detail: z.string().optional(),
});

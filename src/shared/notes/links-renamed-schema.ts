import * as z from 'zod';
import type { ZodType } from 'zod';

import type { LinksRenamed } from './links-renamed';
import { noteIdSchema } from './note-id-schema';

/**
 * Checks a {@link LinksRenamed}.
 */
export const linksRenamedSchema: ZodType<LinksRenamed> = z.object({
  renameId: z.uuid(),
  noteId: noteIdSchema,
  from: z.string(),
  to: z.string(),
  notes: z.number().int().nonnegative(),
});

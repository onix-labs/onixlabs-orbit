import * as z from 'zod';
import type { ZodType } from 'zod';

import type { NoteTemplate } from './note-template';

/**
 * Checks a {@link NoteTemplate}.
 */
export const noteTemplateSchema: ZodType<NoteTemplate> = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  title: z.string(),
  body: z.string(),
  tags: z.array(z.string()),
  isDaily: z.boolean(),
  updatedAt: z.string(),
});

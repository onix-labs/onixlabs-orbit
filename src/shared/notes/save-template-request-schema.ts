import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import { noteLimits } from './note-limits';
import type { SaveTemplateRequest } from './save-template-request';

/**
 * Checks a {@link SaveTemplateRequest}. A template's name is as long as a notebook's may be.
 */
export const saveTemplateRequestSchema: ZodType<SaveTemplateRequest> = z.strictObject({
  noteId: noteIdSchema,
  name: z.string().trim().min(1).max(noteLimits.notebookNameLength),
});

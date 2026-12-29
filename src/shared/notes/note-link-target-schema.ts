import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import { noteLimits } from './note-limits';
import type { NoteLinkTarget } from './note-link-target';

/**
 * Checks a {@link NoteLinkTarget}.
 */
export const noteLinkTargetSchema: ZodType<NoteLinkTarget> = z.strictObject({
  title: z.string().trim().min(1).max(noteLimits.titleLength),
  noteId: noteIdSchema,
});

import { noteIdSchema } from './note-id-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { FindNoteRequest } from './find-note-request';
import { noteLimits } from './note-limits';

/**
 * Checks a {@link FindNoteRequest}.
 */
export const findNoteRequestSchema: ZodType<FindNoteRequest> = z.strictObject({
  title: z.string().trim().min(1).max(noteLimits.titleLength),
  fromNoteId: noteIdSchema.optional(),
});

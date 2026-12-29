import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import type { RestoreRevisionRequest } from './restore-revision-request';

/**
 * Checks a {@link RestoreRevisionRequest}.
 */
export const restoreRevisionRequestSchema: ZodType<RestoreRevisionRequest> = z.strictObject({
  noteId: noteIdSchema,
  revisionId: z.number().int().positive(),
});

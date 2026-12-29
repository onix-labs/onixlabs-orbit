import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AppleNoteBody } from './apple-note-body';

/**
 * Checks what the bodies script answers.
 */
export const appleNoteBodySchema: ZodType<ReadonlyArray<AppleNoteBody>> = z.array(
  z.object({ id: z.string().min(1).max(500), body: z.string() }),
);

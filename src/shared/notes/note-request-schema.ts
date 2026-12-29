import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import type { NoteRequest } from './note-request';

/**
 * Checks a {@link NoteRequest}.
 */
export const noteRequestSchema: ZodType<NoteRequest> = z.strictObject({ id: noteIdSchema });

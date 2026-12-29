import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteIdSchema } from './note-id-schema';
import { NoteState } from './note-state';
import type { SetNoteStateRequest } from './set-note-state-request';

/**
 * Checks a {@link SetNoteStateRequest}.
 */
export const setNoteStateRequestSchema: ZodType<SetNoteStateRequest> = z.strictObject({
  id: noteIdSchema,
  state: z.enum(NoteState),
});

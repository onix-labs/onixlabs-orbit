import * as z from 'zod';
import type { ZodType } from 'zod';

import { isNoteId } from './is-note-id';
import type { NoteId } from './note-id';

/**
 * Checks a {@link NoteId}.
 */
export const noteIdSchema: ZodType<NoteId> = z.custom<NoteId>(isNoteId, { message: 'Not a note id.' });

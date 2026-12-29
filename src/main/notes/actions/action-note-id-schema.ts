import { isNoteId } from '@shared/notes/is-note-id';
import type { NoteId } from '@shared/notes/note-id';
import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks a note id in an action's input. Unlike the messaging schema, this one is a pattern, so
 * an AI model sees it in the action's JSON Schema.
 */
export const actionNoteIdSchema: ZodType<NoteId> = z
  .string()
  .regex(/^note-[0-9a-f-]{36}$/)
  .transform((value: string, context: z.RefinementCtx): NoteId => {
    if (!isNoteId(value)) {
      context.addIssue({ code: 'custom', message: 'Not a note id.' });
      return z.NEVER;
    }
    return value;
  });

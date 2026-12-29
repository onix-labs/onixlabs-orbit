import * as z from 'zod';
import type { ZodType } from 'zod';

import { NoteAttachmentRisk } from './note-attachment-risk';
import type { OpenNoteAttachmentResult } from './open-note-attachment-result';

/**
 * Checks an {@link OpenNoteAttachmentResult}.
 */
export const openNoteAttachmentResultSchema: ZodType<OpenNoteAttachmentResult> = z.strictObject({
  isOpened: z.boolean(),
  risk: z.enum(NoteAttachmentRisk).optional(),
});

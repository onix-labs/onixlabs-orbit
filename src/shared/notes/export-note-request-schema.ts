import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ExportNoteRequest } from './export-note-request';
import { NoteExportFormat } from './note-export-format';
import { noteIdSchema } from './note-id-schema';

/**
 * Checks an {@link ExportNoteRequest}.
 */
export const exportNoteRequestSchema: ZodType<ExportNoteRequest> = z.strictObject({
  id: noteIdSchema,
  format: z.enum(NoteExportFormat),
});

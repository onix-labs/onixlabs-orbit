import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ExportNotesRequest } from './export-notes-request';
import { notebookIdSchema } from './notebook-id-schema';

/**
 * Checks an {@link ExportNotesRequest}.
 */
export const exportNotesRequestSchema: ZodType<ExportNotesRequest> = z.strictObject({
  notebookId: notebookIdSchema.optional(),
});

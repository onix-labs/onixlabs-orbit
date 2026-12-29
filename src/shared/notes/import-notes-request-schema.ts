import * as z from 'zod';
import type { ZodType } from 'zod';

import { ImportSource } from './import-source';
import type { ImportNotesRequest } from './import-notes-request';

/**
 * Checks an {@link ImportNotesRequest}.
 */
export const importNotesRequestSchema: ZodType<ImportNotesRequest> = z.strictObject({
  source: z.enum(ImportSource),
});

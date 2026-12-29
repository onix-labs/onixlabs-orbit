import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SavedPdfResult } from './saved-pdf-result';

/**
 * Checks a {@link SavedPdfResult}.
 */
export const savedPdfResultSchema: ZodType<SavedPdfResult> = z.strictObject({
  fileName: z.string().max(255).optional(),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SaveAsResult } from './save-as-result';

/**
 * Checks a {@link SaveAsResult}.
 */
export const saveAsResultSchema: ZodType<SaveAsResult> = z.strictObject({
  isSaved: z.boolean(),
  fileName: z.string().max(512),
});

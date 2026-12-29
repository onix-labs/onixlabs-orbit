import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SaveAttachmentResult } from './save-attachment-result';

/**
 * Checks a {@link SaveAttachmentResult}.
 */
export const saveAttachmentResultSchema: ZodType<SaveAttachmentResult> = z.strictObject({
  isSaved: z.boolean(),
  isTooLarge: z.boolean().optional(),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SavedAttachments } from './saved-attachments';

/**
 * Checks {@link SavedAttachments}.
 */
export const savedAttachmentsSchema: ZodType<SavedAttachments> = z.strictObject({
  fileNames: z.array(z.string().max(512)).max(500),
});

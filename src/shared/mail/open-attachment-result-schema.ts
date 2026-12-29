import * as z from 'zod';
import type { ZodType } from 'zod';

import { AttachmentOpenRisk } from './attachment-open-risk';
import type { OpenAttachmentResult } from './open-attachment-result';

/**
 * Checks an {@link OpenAttachmentResult}.
 */
export const openAttachmentResultSchema: ZodType<OpenAttachmentResult> = z.strictObject({
  isOpened: z.boolean(),
  fileName: z.string().max(512),
  risk: z.enum(AttachmentOpenRisk).optional(),
});

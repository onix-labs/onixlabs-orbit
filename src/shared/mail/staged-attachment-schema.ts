import * as z from 'zod';
import type { ZodType } from 'zod';

import { maximumAttachmentBytes } from './maximum-attachment-bytes';
import type { StagedAttachment } from './staged-attachment';
import { stagedAttachmentIdSchema } from './staged-attachment-id-schema';

/**
 * Checks a {@link StagedAttachment}.
 */
export const stagedAttachmentSchema: ZodType<StagedAttachment> = z.strictObject({
  id: stagedAttachmentIdSchema,
  name: z.string().min(1).max(255),
  contentType: z.string().min(1).max(255),
  size: z.number().int().min(0).max(maximumAttachmentBytes),
});

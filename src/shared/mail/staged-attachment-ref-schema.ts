import * as z from 'zod';
import type { ZodType } from 'zod';

import { stagedAttachmentIdSchema } from './staged-attachment-id-schema';
import type { StagedAttachmentRef } from './staged-attachment-ref';

/**
 * Checks a {@link StagedAttachmentRef}.
 */
export const stagedAttachmentRefSchema: ZodType<StagedAttachmentRef> = z.strictObject({
  id: stagedAttachmentIdSchema,
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import { maximumAttachmentBytes } from './maximum-attachment-bytes';
import type { StageAttachmentRequest } from './stage-attachment-request';

/**
 * Checks a {@link StageAttachmentRequest}: a name, a type, and at most 150 MB of bytes. Nothing
 * else is taken, a path least of all.
 */
export const stageAttachmentRequestSchema: ZodType<StageAttachmentRequest> = z.strictObject({
  name: z.string().max(1024),
  contentType: z.string().max(255),
  bytes: z
    .instanceof(Uint8Array)
    .refine((bytes: Uint8Array): boolean => bytes.byteLength <= maximumAttachmentBytes, 'The file is too large.'),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AddFileAttachmentRequest } from './add-file-attachment-request';
import { noteLimits } from './note-limits';

/**
 * Checks an {@link AddFileAttachmentRequest}: a name, and no more bytes than one attachment may
 * hold. What the file really is, the main process finds out from the bytes.
 */
export const addFileAttachmentRequestSchema: ZodType<AddFileAttachmentRequest> = z.strictObject({
  fileName: z.string().trim().min(1).max(255),
  bytes: z
    .instanceof(Uint8Array)
    .refine(
      (bytes: Uint8Array): boolean => bytes.byteLength > 0 && bytes.byteLength <= noteLimits.attachmentBytes,
      'The file is empty or too large.',
    ),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AppendStagedFileRequest } from './append-staged-file-request';
import { largestStagedChunk } from './largest-staged-chunk';
import { stagedEventFileIdSchema } from './staged-event-file-id-schema';

/**
 * Checks an {@link AppendStagedFileRequest}.
 */
export const appendStagedFileRequestSchema: ZodType<AppendStagedFileRequest> = z.strictObject({
  id: stagedEventFileIdSchema,
  bytes: z
    .instanceof(Uint8Array)
    .refine(
      (bytes: Uint8Array): boolean => bytes.byteLength > 0 && bytes.byteLength <= largestStagedChunk,
      'The piece is empty or too large.',
    ),
});

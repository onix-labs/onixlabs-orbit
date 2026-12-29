import * as z from 'zod';
import type { ZodType } from 'zod';

import { largestEventUpload } from './largest-event-upload';
import type { StageDroppedFileRequest } from './stage-dropped-file-request';

/**
 * Checks a {@link StageDroppedFileRequest}. A file larger than Orbit sends is refused before any
 * of it is read.
 */
export const stageDroppedFileRequestSchema: ZodType<StageDroppedFileRequest> = z.strictObject({
  name: z.string().trim().min(1).max(255),
  contentType: z.string().max(255),
  size: z.int().min(1).max(largestEventUpload),
});

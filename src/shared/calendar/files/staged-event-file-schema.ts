import * as z from 'zod';
import type { ZodType } from 'zod';

import { largestEventUpload } from './largest-event-upload';
import type { StagedEventFile } from './staged-event-file';
import { stagedEventFileIdSchema } from './staged-event-file-id-schema';

/**
 * Checks a {@link StagedEventFile}.
 */
export const stagedEventFileSchema: ZodType<StagedEventFile> = z.strictObject({
  id: stagedEventFileIdSchema,
  name: z.string().min(1).max(255),
  contentType: z.string().min(1).max(255),
  size: z.int().min(0).max(largestEventUpload),
});

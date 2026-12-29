import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ReleaseStagedFilesRequest } from './release-staged-files-request';
import { stagedEventFileIdSchema } from './staged-event-file-id-schema';

/**
 * Checks a {@link ReleaseStagedFilesRequest}.
 */
export const releaseStagedFilesRequestSchema: ZodType<ReleaseStagedFilesRequest> = z.strictObject({
  ids: z.array(stagedEventFileIdSchema).max(100),
});

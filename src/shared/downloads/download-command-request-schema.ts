import * as z from 'zod';
import type { ZodType } from 'zod';

import { DownloadCommand } from './download-command';
import type { DownloadCommandRequest } from './download-command-request';

/**
 * Checks a {@link DownloadCommandRequest}.
 */
export const downloadCommandRequestSchema: ZodType<DownloadCommandRequest> = z.strictObject({
  id: z.string().min(1).max(64),
  command: z.enum(DownloadCommand),
});

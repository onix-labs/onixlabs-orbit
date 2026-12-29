import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DownloadEntry } from './download-entry';
import { DownloadState } from './download-state';

/**
 * Checks a {@link DownloadEntry}.
 */
export const downloadEntrySchema: ZodType<DownloadEntry> = z.object({
  id: z.string().min(1),
  url: z.string(),
  pageUrl: z.union([z.string(), z.undefined()]),
  fileName: z.string(),
  savePath: z.string(),
  mimeType: z.string(),
  totalBytes: z.number().nonnegative(),
  receivedBytes: z.number().nonnegative(),
  bytesPerSecond: z.number().nonnegative(),
  secondsLeft: z.union([z.number().nonnegative(), z.undefined()]),
  state: z.enum(DownloadState),
  canResume: z.boolean(),
  isDangerous: z.boolean(),
  isPrivate: z.boolean(),
  startedAt: z.number(),
  finishedAt: z.union([z.number(), z.undefined()]),
});

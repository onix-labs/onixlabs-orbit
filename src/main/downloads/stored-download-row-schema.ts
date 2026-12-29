import { DownloadState } from '@shared/downloads/download-state';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { StoredDownloadRow } from './stored-download-row';

/**
 * Checks a row of the `downloads` table. A row that no longer passes (after a downgrade, or a
 * hand-edited file) is skipped rather than breaking the whole list.
 */
export const storedDownloadRowSchema: ZodType<StoredDownloadRow> = z.object({
  id: z.string(),
  url: z.string(),
  urlChain: z.string(),
  pageUrl: z.string().nullable(),
  fileName: z.string(),
  savePath: z.string(),
  partialPath: z.string(),
  mimeType: z.string(),
  totalBytes: z.number(),
  receivedBytes: z.number(),
  state: z.enum(DownloadState),
  eTag: z.string(),
  lastModified: z.string(),
  isDangerous: z.number(),
  sessionLabel: z.string(),
  startedAt: z.number(),
  finishedAt: z.number().nullable(),
});

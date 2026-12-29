import * as z from 'zod';
import type { ZodType } from 'zod';

import { downloadEntrySchema } from './download-entry-schema';
import type { DownloadList } from './download-list';

/**
 * Checks a {@link DownloadList}.
 */
export const downloadListSchema: ZodType<DownloadList> = z.object({ entries: z.array(downloadEntrySchema) });

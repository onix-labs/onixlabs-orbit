import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DownloadSettings } from './download-settings';

/**
 * Checks a complete {@link DownloadSettings}.
 */
export const downloadSettingsSchema: ZodType<DownloadSettings> = z.object({
  folder: z.string().min(1),
  askWhereToSave: z.boolean(),
  openSafeFilesWhenDone: z.boolean(),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DownloadSettingsUpdate } from './download-settings-update';

/**
 * Checks a {@link DownloadSettingsUpdate}. Unknown keys, such as `folder`, are refused.
 */
export const downloadSettingsUpdateSchema: ZodType<DownloadSettingsUpdate> = z.strictObject({
  askWhereToSave: z.boolean().optional(),
  openSafeFilesWhenDone: z.boolean().optional(),
});

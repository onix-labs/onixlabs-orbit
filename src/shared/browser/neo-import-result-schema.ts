import * as z from 'zod';
import type { ZodType } from 'zod';

import type { NeoImportResult } from './neo-import-result';
import { NeoImportStatus } from './neo-import-status';

/**
 * Checks a {@link NeoImportResult}.
 */
export const neoImportResultSchema: ZodType<NeoImportResult> = z.strictObject({
  status: z.enum(NeoImportStatus),
  folder: z.string().max(4096),
  bookmarks: z.number().int().min(0),
  skippedBookmarks: z.number().int().min(0),
  visits: z.number().int().min(0),
  skippedVisits: z.number().int().min(0),
  dockedApps: z
    .array(
      z.strictObject({
        name: z.string().max(200),
        homeUrl: z.url({ protocol: /^https?$/ }),
        isMuted: z.boolean(),
      }),
    )
    .max(200),
});

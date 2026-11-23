import { z, type ZodType } from 'zod';

import type { BrowserPreferences } from './browser-preferences';
import { PdfHandling } from './pdf-handling';

/**
 * Checks {@link BrowserPreferences}.
 */
export const browserPreferencesSchema: ZodType<BrowserPreferences> = z.strictObject({
  pdfs: z.enum(PdfHandling),
  blockAds: z.boolean(),
  blockAdsInDockedApps: z.boolean(),
  sleepTabsAfterMinutes: z
    .number()
    .int()
    .min(0)
    .max(24 * 60),
});

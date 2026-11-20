import { z, type ZodType } from 'zod';

import { ColorScheme } from './color-scheme';
import type { SettingsUpdate } from './settings-update';

/**
 * Checks a {@link SettingsUpdate}. Unknown keys are refused rather than ignored, so a typo in a
 * caller fails loudly.
 */
export const settingsUpdateSchema: ZodType<SettingsUpdate> = z.strictObject({
  colorScheme: z.enum(ColorScheme).optional(),
  homePage: z.url({ protocol: /^https?$/ }).optional(),
});

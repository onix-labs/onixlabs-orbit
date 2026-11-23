import { z, type ZodType } from 'zod';

import { ColorScheme } from './color-scheme';
import { NewTabShows } from './new-tab-shows';
import type { SettingsUpdate } from './settings-update';
import { OptionalPart } from './optional-part';

/**
 * Checks a {@link SettingsUpdate}. Unknown keys are refused rather than ignored, so a typo in a
 * caller fails loudly.
 */
export const settingsUpdateSchema: ZodType<SettingsUpdate> = z.strictObject({
  colorScheme: z.enum(ColorScheme).optional(),
  homePage: z.url({ protocol: /^https?$/ }).optional(),
  newTabShows: z.enum(NewTabShows).optional(),
  isSideStripShown: z.boolean().optional(),
  hiddenParts: z.array(z.enum(OptionalPart)).optional(),
  pagesFollowTheme: z.boolean().optional(),
  keepsRunningInMenuBar: z.boolean().optional(),
  opensAtLogin: z.boolean().optional(),
});

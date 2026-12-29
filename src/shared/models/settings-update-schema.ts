import * as z from 'zod';
import type { ZodType } from 'zod';

import { AssistantPanelWidths } from './assistant-panel-widths';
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
  isAssistantPanelShown: z.boolean().optional(),
  assistantPanelWidth: z.number().int().min(AssistantPanelWidths.Narrowest).max(AssistantPanelWidths.Widest).optional(),
  hiddenParts: z.array(z.enum(OptionalPart)).optional(),
  pagesFollowTheme: z.boolean().optional(),
  keepsRunningInMenuBar: z.boolean().optional(),
  opensAtLogin: z.boolean().optional(),
  updatesAutomatically: z.boolean().optional(),
  isSetupDone: z.boolean().optional(),
});

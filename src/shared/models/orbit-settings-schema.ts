import * as z from 'zod';
import type { ZodType } from 'zod';

import { AssistantPanelWidths } from './assistant-panel-widths';
import { ColorScheme } from './color-scheme';
import { NewTabShows } from './new-tab-shows';
import type { OrbitSettings } from './orbit-settings';
import { OptionalPart } from './optional-part';

/**
 * Checks a complete {@link OrbitSettings}.
 */
export const orbitSettingsSchema: ZodType<OrbitSettings> = z.object({
  colorScheme: z.enum(ColorScheme),
  homePage: z.url({ protocol: /^https?$/ }),
  newTabShows: z.enum(NewTabShows),
  isSideStripShown: z.boolean(),
  isAssistantPanelShown: z.boolean(),
  assistantPanelWidth: z.number().int().min(AssistantPanelWidths.Narrowest).max(AssistantPanelWidths.Widest),
  hiddenParts: z.array(z.enum(OptionalPart)),
  pagesFollowTheme: z.boolean(),
  keepsRunningInMenuBar: z.boolean(),
  opensAtLogin: z.boolean(),
  updatesAutomatically: z.boolean(),
  isSetupDone: z.boolean(),
});

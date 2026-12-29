import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BrowserLayout } from './browser-layout';
import { SidePanelWidths } from './side-panel-widths';

/**
 * Checks a {@link BrowserLayout}; the width must be one the divider can be dragged to.
 */
export const browserLayoutSchema: ZodType<BrowserLayout> = z.strictObject({
  sidePanelWidth: z.number().int().min(SidePanelWidths.Narrowest).max(SidePanelWidths.Widest),
  showsTabs: z.boolean(),
  showsBookmarks: z.boolean(),
});

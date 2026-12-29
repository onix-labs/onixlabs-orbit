import * as z from 'zod';
import type { ZodType } from 'zod';

import { menuEntrySchema } from './menu-entry-schema';
import { popupAnchorSchema } from './popup-anchor-schema';
import { PopupPlacement } from './popup-placement';
import type { WindowMenuRequest } from './window-menu-request';

/**
 * Checks a {@link WindowMenuRequest}.
 */
export const windowMenuRequestSchema: ZodType<WindowMenuRequest> = z.strictObject({
  anchor: popupAnchorSchema,
  placement: z.enum(PopupPlacement),
  label: z.string().max(200),
  entries: z.array(menuEntrySchema).max(100),
});

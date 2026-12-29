import * as z from 'zod';
import type { ZodType } from 'zod';

import type { PopupAnchor } from './popup-anchor';

const coordinate: z.ZodNumber = z.number().min(-100_000).max(100_000);

/**
 * Checks a {@link PopupAnchor}.
 */
export const popupAnchorSchema: ZodType<PopupAnchor> = z.strictObject({
  x: coordinate,
  y: coordinate,
  width: z.number().min(0).max(100_000),
  height: z.number().min(0).max(100_000),
});

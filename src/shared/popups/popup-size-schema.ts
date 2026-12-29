import * as z from 'zod';
import type { ZodType } from 'zod';

import type { PopupSize } from './popup-size';

/**
 * Checks a {@link PopupSize}.
 */
export const popupSizeSchema: ZodType<PopupSize> = z.strictObject({
  sequence: z.number().int().min(0),
  width: z.number().min(0).max(10_000),
  height: z.number().min(0).max(10_000),
});

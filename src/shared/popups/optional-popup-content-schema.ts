import * as z from 'zod';
import type { ZodType } from 'zod';

import type { PopupContent } from './popup-content';
import { popupContentSchema } from './popup-content-schema';

/**
 * Checks what a pop-up window should show, or `undefined` while it is hidden.
 */
export const optionalPopupContentSchema: ZodType<PopupContent | undefined> = z.union([
  popupContentSchema,
  z.undefined(),
]);

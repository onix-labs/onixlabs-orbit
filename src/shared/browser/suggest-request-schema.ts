import * as z from 'zod';
import type { ZodType } from 'zod';

import { popupAnchorSchema } from '../popups/popup-anchor-schema';
import type { SuggestRequest } from './suggest-request';

/**
 * Checks a {@link SuggestRequest}.
 */
export const suggestRequestSchema: ZodType<SuggestRequest> = z.strictObject({
  input: z.string().max(2000),
  anchor: popupAnchorSchema,
  selectedIndex: z.number().int().min(-1).max(20),
});

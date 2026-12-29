import * as z from 'zod';
import type { ZodType } from 'zod';

import { MediaAction } from './media-action';
import type { MediaActionRequest } from './media-action-request';

/**
 * Checks a {@link MediaActionRequest}.
 */
export const mediaActionRequestSchema: ZodType<MediaActionRequest> = z.strictObject({
  action: z.enum(MediaAction),
});

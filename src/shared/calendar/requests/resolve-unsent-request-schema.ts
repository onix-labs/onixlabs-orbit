import * as z from 'zod';
import type { ZodType } from 'zod';

import { UnsentResolution } from '../models/unsent-resolution';
import type { ResolveUnsentRequest } from './resolve-unsent-request';

/**
 * Checks a {@link ResolveUnsentRequest}.
 */
export const resolveUnsentRequestSchema: ZodType<ResolveUnsentRequest> = z.strictObject({
  id: z.int().min(1).max(Number.MAX_SAFE_INTEGER),
  resolution: z.enum(UnsentResolution),
});

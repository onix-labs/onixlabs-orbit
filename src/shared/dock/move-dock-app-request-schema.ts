import * as z from 'zod';
import type { ZodType } from 'zod';

import { dockAppIdSchema } from './dock-app-id-schema';
import type { MoveDockAppRequest } from './move-dock-app-request';

/**
 * Checks a {@link MoveDockAppRequest}.
 */
export const moveDockAppRequestSchema: ZodType<MoveDockAppRequest> = z.strictObject({
  appId: dockAppIdSchema,
  toIndex: z.number().int().min(0).max(1000),
});

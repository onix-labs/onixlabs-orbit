import * as z from 'zod';
import type { ZodType } from 'zod';

import { pageBoundsSchema } from '../browser/page-bounds-schema';
import { dockAppIdSchema } from './dock-app-id-schema';
import type { DockPageBoundsRequest } from './dock-page-bounds-request';

/**
 * Checks a {@link DockPageBoundsRequest}.
 */
export const dockPageBoundsRequestSchema: ZodType<DockPageBoundsRequest> = z.strictObject({
  appId: dockAppIdSchema,
  bounds: pageBoundsSchema,
});

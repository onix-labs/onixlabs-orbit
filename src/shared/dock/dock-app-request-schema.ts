import * as z from 'zod';
import type { ZodType } from 'zod';

import { dockAppIdSchema } from './dock-app-id-schema';
import type { DockAppRequest } from './dock-app-request';

/**
 * Checks a {@link DockAppRequest}.
 */
export const dockAppRequestSchema: ZodType<DockAppRequest> = z.strictObject({ appId: dockAppIdSchema });

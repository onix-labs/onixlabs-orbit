import { z, type ZodType } from 'zod';

import { dockAppIdSchema } from './dock-app-id-schema';
import { dockHomeUrlSchema } from './dock-home-url-schema';
import { dockIconUrlSchema } from './dock-icon-url-schema';
import { dockNameSchema } from './dock-name-schema';
import { DockUserAgent } from './dock-user-agent';
import type { UpdateDockAppRequest } from './update-dock-app-request';

/**
 * Checks an {@link UpdateDockAppRequest}.
 */
export const updateDockAppRequestSchema: ZodType<UpdateDockAppRequest> = z.strictObject({
  appId: dockAppIdSchema,
  name: dockNameSchema.optional(),
  homeUrl: dockHomeUrlSchema.optional(),
  isMuted: z.boolean().optional(),
  userAgent: z.enum(DockUserAgent).optional(),
  chosenIconUrl: dockIconUrlSchema.optional(),
  useSiteIcon: z.boolean().optional(),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AddDockAppRequest } from './add-dock-app-request';
import { dockHomeUrlSchema } from './dock-home-url-schema';
import { dockIconUrlSchema } from './dock-icon-url-schema';
import { dockNameSchema } from './dock-name-schema';
import { DockUserAgent } from './dock-user-agent';

/**
 * Checks an {@link AddDockAppRequest}.
 */
export const addDockAppRequestSchema: ZodType<AddDockAppRequest> = z.strictObject({
  name: dockNameSchema,
  homeUrl: dockHomeUrlSchema,
  iconUrl: dockIconUrlSchema.optional(),
  copyBrowserSignIn: z.boolean(),
  userAgent: z.enum(DockUserAgent).optional(),
});

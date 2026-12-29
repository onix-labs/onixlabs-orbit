import * as z from 'zod';
import type { ZodType } from 'zod';

import { DockAppCommand } from './dock-app-command';
import type { DockAppCommandRequest } from './dock-app-command-request';
import { dockAppIdSchema } from './dock-app-id-schema';

/**
 * Checks a {@link DockAppCommandRequest}.
 */
export const dockAppCommandRequestSchema: ZodType<DockAppCommandRequest> = z.strictObject({
  appId: dockAppIdSchema,
  command: z.enum(DockAppCommand),
});

import * as z from 'zod';
import type { ZodType } from 'zod';

import { dockAppStateSchema } from './dock-app-state-schema';
import type { DockState } from './dock-state';

/**
 * Checks a {@link DockState}.
 */
export const dockStateSchema: ZodType<DockState> = z.object({
  apps: z.array(dockAppStateSchema),
  totalUnread: z.number().int().min(0),
});

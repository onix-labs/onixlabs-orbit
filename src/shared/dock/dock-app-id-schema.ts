import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DockAppId } from './dock-app-id';
import { isDockAppId } from './is-dock-app-id';

/**
 * Checks a {@link DockAppId}.
 */
export const dockAppIdSchema: ZodType<DockAppId> = z.custom<DockAppId>(isDockAppId, {
  message: 'Not a docked app id.',
});

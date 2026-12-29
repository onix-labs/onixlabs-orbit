import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DockIconOptions } from './dock-icon-options';
import { dockIconUrlSchema } from './dock-icon-url-schema';

/** Only downloaded pictures: an address would be fetched by the window, with nothing checking it. */
const pictureSchema: z.ZodString = dockIconUrlSchema.startsWith('data:image/');

/**
 * Checks a {@link DockIconOptions}.
 */
export const dockIconOptionsSchema: ZodType<DockIconOptions> = z.strictObject({
  appIcon: pictureSchema.optional(),
  favicon: pictureSchema.optional(),
});

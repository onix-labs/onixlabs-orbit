import { z, type ZodType } from 'zod';

import { MenuCommand } from './menu-command';
import type { MenuCommandRequest } from './menu-command-request';

/**
 * Checks a {@link MenuCommandRequest}.
 */
export const menuCommandRequestSchema: ZodType<MenuCommandRequest> = z.strictObject({
  command: z.enum(MenuCommand),
});

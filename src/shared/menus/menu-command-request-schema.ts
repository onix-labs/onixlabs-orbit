import * as z from 'zod';
import type { ZodType } from 'zod';

import { maximumMailtoLength } from '../web/parse-mailto-url';
import { MenuCommand } from './menu-command';
import type { MenuCommandRequest } from './menu-command-request';

/**
 * Checks a {@link MenuCommandRequest}.
 */
export const menuCommandRequestSchema: ZodType<MenuCommandRequest> = z.strictObject({
  command: z.enum(MenuCommand),
  mailto: z
    .string()
    .max(maximumMailtoLength)
    .regex(/^mailto:/i)
    .optional(),
});

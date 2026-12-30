import * as z from 'zod';
import type { ZodType } from 'zod';

import { ShellCommand } from './shell-command';
import type { ShellCommandEvent } from './shell-command-event';
import { tabIdSchema } from './tab-id-schema';

/**
 * Checks a {@link ShellCommandEvent}.
 */
export const shellCommandEventSchema: ZodType<ShellCommandEvent> = z.strictObject({
  command: z.enum(ShellCommand),
  tabId: tabIdSchema.optional(),
});

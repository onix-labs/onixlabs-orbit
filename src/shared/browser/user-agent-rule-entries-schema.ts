import * as z from 'zod';
import type { ZodType } from 'zod';

import { UserAgentPreset } from './user-agent-preset';
import type { UserAgentRuleEntry } from './user-agent-rule-entry';

/**
 * Checks the lines of Settings › Browser › Site compatibility.
 */
export const userAgentRuleEntriesSchema: ZodType<ReadonlyArray<UserAgentRuleEntry>> = z
  .array(
    z.strictObject({
      host: z.string().max(253),
      preset: z.enum(UserAgentPreset),
      builtInPreset: z.enum(UserAgentPreset).optional(),
      isUserRule: z.boolean(),
    }),
  )
  .max(500);

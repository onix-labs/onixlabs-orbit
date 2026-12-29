import * as z from 'zod';
import type { ZodType } from 'zod';

import { isHostPattern } from './is-host-pattern';
import { normalizeHostPattern } from './normalize-host-pattern';
import { UserAgentPreset } from './user-agent-preset';
import type { UserAgentRule } from './user-agent-rule';

/**
 * Checks a {@link UserAgentRule}, and puts its host in the form rules are kept in.
 */
export const userAgentRuleSchema: ZodType<UserAgentRule> = z.strictObject({
  host: z
    .string()
    .max(253)
    .refine(isHostPattern, 'A host such as example.com, or *.example.com for its subdomains too')
    .transform(normalizeHostPattern),
  preset: z.enum(UserAgentPreset),
});

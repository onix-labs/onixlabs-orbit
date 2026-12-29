import * as z from 'zod';
import type { ZodType } from 'zod';

import { normalizeHostPattern } from './normalize-host-pattern';
import type { UserAgentRuleHostRequest } from './user-agent-rule-host-request';

/**
 * Checks a {@link UserAgentRuleHostRequest}.
 */
export const userAgentRuleHostRequestSchema: ZodType<UserAgentRuleHostRequest> = z.strictObject({
  host: z.string().min(1).max(253).transform(normalizeHostPattern),
});

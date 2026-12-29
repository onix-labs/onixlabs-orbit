import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../../accounts/account-id-schema';
import { mailRuleIdSchema } from './mail-rule-id-schema';
import type { SetMailRuleEnabledRequest } from './set-mail-rule-enabled-request';

/**
 * Checks a {@link SetMailRuleEnabledRequest}.
 */
export const setMailRuleEnabledRequestSchema: ZodType<SetMailRuleEnabledRequest> = z.strictObject({
  accountId: accountIdSchema,
  ruleId: mailRuleIdSchema,
  isEnabled: z.boolean(),
});

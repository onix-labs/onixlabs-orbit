import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../../accounts/account-id-schema';
import { mailRuleDraftSchema } from './mail-rule-draft-schema';
import { mailRuleIdSchema } from './mail-rule-id-schema';
import type { SaveMailRuleRequest } from './save-mail-rule-request';

/**
 * Checks a {@link SaveMailRuleRequest}.
 */
export const saveMailRuleRequestSchema: ZodType<SaveMailRuleRequest> = z.strictObject({
  accountId: accountIdSchema,
  ruleId: mailRuleIdSchema.optional(),
  rule: mailRuleDraftSchema,
});

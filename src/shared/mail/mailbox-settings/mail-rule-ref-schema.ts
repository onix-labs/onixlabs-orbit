import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../../accounts/account-id-schema';
import { mailRuleIdSchema } from './mail-rule-id-schema';
import type { MailRuleRef } from './mail-rule-ref';

/**
 * Checks a {@link MailRuleRef}.
 */
export const mailRuleRefSchema: ZodType<MailRuleRef> = z.strictObject({
  accountId: accountIdSchema,
  ruleId: mailRuleIdSchema,
});

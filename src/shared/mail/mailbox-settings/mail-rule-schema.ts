import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailRule } from './mail-rule';
import { mailRuleActionsSchema } from './mail-rule-actions-schema';
import { mailRuleConditionsSchema } from './mail-rule-conditions-schema';
import { mailRuleIdSchema } from './mail-rule-id-schema';
import { ruleTextSchema } from './rule-text-schema';

/**
 * Checks a {@link MailRule}.
 */
export const mailRuleSchema: ZodType<MailRule> = z.strictObject({
  id: mailRuleIdSchema,
  name: ruleTextSchema,
  isEnabled: z.boolean(),
  conditions: mailRuleConditionsSchema,
  actions: mailRuleActionsSchema,
  isEditable: z.boolean(),
  summary: z.string().max(2000),
});

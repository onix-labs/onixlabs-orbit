import * as z from 'zod';
import type { ZodType } from 'zod';

import { mailRuleActionsSchema } from './mail-rule-actions-schema';
import { mailRuleConditionsSchema } from './mail-rule-conditions-schema';
import type { MailRuleDraft } from './mail-rule-draft';
import { ruleTextSchema } from './rule-text-schema';

/**
 * Checks a {@link MailRuleDraft}.
 */
export const mailRuleDraftSchema: ZodType<MailRuleDraft> = z.strictObject({
  name: ruleTextSchema,
  isEnabled: z.boolean(),
  conditions: mailRuleConditionsSchema,
  actions: mailRuleActionsSchema,
});

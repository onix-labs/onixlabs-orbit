import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailRuleConditions } from './mail-rule-conditions';
import { ruleTextSchema } from './rule-text-schema';

/**
 * Checks {@link MailRuleConditions}.
 */
export const mailRuleConditionsSchema: ZodType<MailRuleConditions> = z.strictObject({
  from: ruleTextSchema.optional(),
  to: ruleTextSchema.optional(),
  subjectContains: ruleTextSchema.optional(),
  hasAttachment: z.boolean(),
});

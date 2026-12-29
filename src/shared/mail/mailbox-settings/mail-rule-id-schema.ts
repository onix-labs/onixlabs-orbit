import * as z from 'zod';
import type { ZodType } from 'zod';

import { isMailRuleId } from './is-mail-rule-id';
import type { MailRuleId } from './mail-rule-id';

/**
 * Checks a {@link MailRuleId}.
 */
export const mailRuleIdSchema: ZodType<MailRuleId> = z.custom<MailRuleId>(isMailRuleId, {
  message: 'Not a rule id.',
});

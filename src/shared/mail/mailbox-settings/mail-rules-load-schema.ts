import * as z from 'zod';
import type { ZodType } from 'zod';

import { mailRuleFeaturesSchema } from './mail-rule-features-schema';
import { mailRuleSchema } from './mail-rule-schema';
import type { MailRulesLoad } from './mail-rules-load';
import { MailboxSettingsStatus } from './mailbox-settings-status';

/**
 * Checks a {@link MailRulesLoad}.
 */
export const mailRulesLoadSchema: ZodType<MailRulesLoad> = z.strictObject({
  status: z.enum(MailboxSettingsStatus),
  rules: z.array(mailRuleSchema).max(1000),
  features: mailRuleFeaturesSchema,
  needsPermissionToChange: z.boolean(),
});

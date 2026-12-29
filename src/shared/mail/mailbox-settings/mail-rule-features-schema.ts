import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailRuleFeatures } from './mail-rule-features';

/**
 * Checks {@link MailRuleFeatures}.
 */
export const mailRuleFeaturesSchema: ZodType<MailRuleFeatures> = z.strictObject({
  hasNames: z.boolean(),
  canDisable: z.boolean(),
  canStopProcessing: z.boolean(),
  canFlag: z.boolean(),
  canLabel: z.boolean(),
});

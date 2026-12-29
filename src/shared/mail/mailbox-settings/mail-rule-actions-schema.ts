import * as z from 'zod';
import type { ZodType } from 'zod';

import { mailFolderIdSchema } from '../mail-folder-id-schema';
import type { MailRuleActions } from './mail-rule-actions';
import { ruleTextSchema } from './rule-text-schema';

/**
 * Checks {@link MailRuleActions}.
 */
export const mailRuleActionsSchema: ZodType<MailRuleActions> = z.strictObject({
  moveToFolderId: mailFolderIdSchema.optional(),
  labelId: mailFolderIdSchema.optional(),
  markRead: z.boolean(),
  flag: z.boolean(),
  delete: z.boolean(),
  forwardTo: ruleTextSchema.optional(),
  stopProcessing: z.boolean(),
});

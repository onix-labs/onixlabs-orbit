import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import type { MailNotificationSettings } from './mail-notification-settings';

/**
 * Checks {@link MailNotificationSettings}.
 */
export const mailNotificationSettingsSchema: ZodType<MailNotificationSettings> = z.strictObject({
  isEnabled: z.boolean(),
  isInboxOnly: z.boolean(),
  isPreviewShown: z.boolean(),
  isSilent: z.boolean(),
  isDockCountShown: z.boolean(),
  mutedAccountIds: z.array(accountIdSchema).max(100),
});

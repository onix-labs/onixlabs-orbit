import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AutoReplyLoad } from './auto-reply-load';
import { autoReplySchema } from './auto-reply-schema';
import { MailboxSettingsStatus } from './mailbox-settings-status';

/**
 * Checks an {@link AutoReplyLoad}.
 */
export const autoReplyLoadSchema: ZodType<AutoReplyLoad> = z.strictObject({
  status: z.enum(MailboxSettingsStatus),
  autoReply: autoReplySchema.optional(),
  hasSubject: z.boolean(),
  hasExternalMessage: z.boolean(),
  needsPermissionToChange: z.boolean(),
});

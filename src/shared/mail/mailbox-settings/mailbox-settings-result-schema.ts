import * as z from 'zod';
import type { ZodType } from 'zod';

import { MailboxSettingsOutcome } from './mailbox-settings-outcome';
import type { MailboxSettingsResult } from './mailbox-settings-result';

/**
 * Checks a {@link MailboxSettingsResult}.
 */
export const mailboxSettingsResultSchema: ZodType<MailboxSettingsResult> = z.strictObject({
  outcome: z.enum(MailboxSettingsOutcome),
  message: z.string().max(500).optional(),
});

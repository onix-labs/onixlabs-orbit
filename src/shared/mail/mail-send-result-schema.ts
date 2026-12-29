import * as z from 'zod';
import type { ZodType } from 'zod';

import { MailSendFailure } from './mail-send-failure';
import type { MailSendResult } from './mail-send-result';

/**
 * Checks a {@link MailSendResult}: a failed send says why, and a sent one doesn't.
 */
export const mailSendResultSchema: ZodType<MailSendResult> = z.union([
  z.strictObject({
    isSent: z.literal(true),
    isQueued: z.boolean().optional(),
    heldId: z.int().positive().optional(),
    heldUntil: z.iso.datetime({ offset: true }).optional(),
    scheduledFor: z.iso.datetime({ offset: true }).optional(),
    isHeldByOrbit: z.boolean().optional(),
  }),
  z.strictObject({ isSent: z.literal(false), failure: z.enum(MailSendFailure) }),
]);

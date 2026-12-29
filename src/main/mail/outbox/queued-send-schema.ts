import { outgoingMailSchema } from '@shared/mail/outgoing-mail-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { QueuedSend } from './queued-send';

/**
 * Checks a {@link QueuedSend} read back from the outbox.
 */
export const queuedSendSchema: ZodType<QueuedSend> = z.object({
  mail: outgoingMailSchema,
  files: z.array(
    z.object({
      name: z.string().max(1024),
      contentType: z.string().max(256),
      base64: z.string(),
      contentId: z.string().max(256).optional(),
    }),
  ),
});

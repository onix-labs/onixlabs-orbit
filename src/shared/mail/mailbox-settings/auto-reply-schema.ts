import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AutoReply } from './auto-reply';
import { AutoReplyAudience } from './auto-reply-audience';
import { AutoReplyState } from './auto-reply-state';
import { autoReplyTextSchema } from './auto-reply-text-schema';

/**
 * Checks an {@link AutoReply}.
 */
export const autoReplySchema: ZodType<AutoReply> = z.strictObject({
  state: z.enum(AutoReplyState),
  startsAt: z.iso.datetime({ offset: true }).optional(),
  endsAt: z.iso.datetime({ offset: true }).optional(),
  message: autoReplyTextSchema,
  externalMessage: autoReplyTextSchema.optional(),
  subject: z
    .string()
    .max(250)
    .refine((text: string): boolean => !/[\u0000-\u001f\u007f]/.test(text), 'No control characters.')
    .optional(),
  audience: z.enum(AutoReplyAudience),
});

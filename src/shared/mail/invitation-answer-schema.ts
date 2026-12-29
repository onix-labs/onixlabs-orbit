import * as z from 'zod';
import type { ZodType } from 'zod';

import type { InvitationAnswer } from './invitation-answer';

/**
 * Checks an {@link InvitationAnswer}.
 */
export const invitationAnswerSchema: ZodType<InvitationAnswer> = z.object({
  title: z.string().max(2000),
  repliedTo: z.union([z.string().max(512), z.undefined()]),
});

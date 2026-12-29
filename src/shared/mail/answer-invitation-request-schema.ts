import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { InvitationResponse } from '../calendar/models/invitation-response';
import type { AnswerInvitationRequest } from './answer-invitation-request';
import { mailMessageIdSchema } from './mail-message-id-schema';

/**
 * Checks an {@link AnswerInvitationRequest}.
 */
export const answerInvitationRequestSchema: ZodType<AnswerInvitationRequest> = z.strictObject({
  accountId: accountIdSchema,
  messageId: mailMessageIdSchema,
  response: z.enum(InvitationResponse),
});

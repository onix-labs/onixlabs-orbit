import * as z from 'zod';

import type { UnsentDraft } from '../../mail/unsent-draft';
import { unsentDraftSchema } from '../../mail/unsent-draft-schema';
import type { CancelScheduledRequest } from '../../mail/cancel-scheduled-request';
import { cancelScheduledRequestSchema } from '../../mail/cancel-scheduled-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Takes back a message set to send later, kept as an unsent message to edit when asked.
 */
export const cancelScheduledMailContract: InvokeContract<CancelScheduledRequest, UnsentDraft | null> = {
  channel: IpcChannel.MailCancelScheduled,
  request: cancelScheduledRequestSchema,
  response: z.union([unsentDraftSchema, z.null()]),
};

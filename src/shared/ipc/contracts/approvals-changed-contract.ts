import * as z from 'zod';

import type { ApprovalRequest } from '../../ai/approval-request';
import { approvalRequestSchema } from '../../ai/approval-request-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window which approval requests are waiting, so a prompt reaches the user wherever they are.
 */
export const approvalsChangedContract: EventContract<ReadonlyArray<ApprovalRequest>> = {
  channel: IpcChannel.AiApprovalsChanged,
  payload: z.array(approvalRequestSchema),
};

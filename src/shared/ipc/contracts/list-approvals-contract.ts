import * as z from 'zod';

import type { ApprovalRequest } from '../../ai/approval-request';
import { approvalRequestSchema } from '../../ai/approval-request-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the approval requests waiting for the user.
 */
export const listApprovalsContract: InvokeContract<EmptyRequest, ReadonlyArray<ApprovalRequest>> = {
  channel: IpcChannel.AiListApprovals,
  request: emptyRequestSchema,
  response: z.array(approvalRequestSchema),
};

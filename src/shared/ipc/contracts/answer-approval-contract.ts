import * as z from 'zod';

import type { ApprovalAnswer } from '../../ai/approval-answer';
import { approvalAnswerSchema } from '../../ai/approval-answer-schema';
import type { ApprovalRequest } from '../../ai/approval-request';
import { approvalRequestSchema } from '../../ai/approval-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Answers an approval request.
 */
export const answerApprovalContract: InvokeContract<ApprovalAnswer, ReadonlyArray<ApprovalRequest>> = {
  channel: IpcChannel.AiAnswerApproval,
  request: approvalAnswerSchema,
  response: z.array(approvalRequestSchema),
};

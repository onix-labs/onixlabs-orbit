import type { BackgroundBudgetStatus } from '../../ai/background-budget-status';
import { backgroundBudgetStatusSchema } from '../../ai/background-budget-status-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the background budget and what agents have spent against it.
 */
export const getBackgroundBudgetContract: InvokeContract<EmptyRequest, BackgroundBudgetStatus> = {
  channel: IpcChannel.AiGetBackgroundBudget,
  request: emptyRequestSchema,
  response: backgroundBudgetStatusSchema,
};

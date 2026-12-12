import type { BackgroundBudget } from '../../ai/background-budget';
import { backgroundBudgetSchema } from '../../ai/background-budget-schema';
import type { BackgroundBudgetStatus } from '../../ai/background-budget-status';
import { backgroundBudgetStatusSchema } from '../../ai/background-budget-status-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Sets the background budget.
 */
export const setBackgroundBudgetContract: InvokeContract<BackgroundBudget, BackgroundBudgetStatus> = {
  channel: IpcChannel.AiSetBackgroundBudget,
  request: backgroundBudgetSchema,
  response: backgroundBudgetStatusSchema,
};

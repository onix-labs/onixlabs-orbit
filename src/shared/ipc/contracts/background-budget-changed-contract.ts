import type { BackgroundBudgetStatus } from '../../ai/background-budget-status';
import { backgroundBudgetStatusSchema } from '../../ai/background-budget-status-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window what agents have spent on background work, and whether they are paused.
 */
export const backgroundBudgetChangedContract: EventContract<BackgroundBudgetStatus> = {
  channel: IpcChannel.AiBackgroundBudgetChanged,
  payload: backgroundBudgetStatusSchema,
};

import { findResultSchema } from '../../browser/find-result-schema';
import type { FindResult } from '../../browser/find-result';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells a window how many matches its find bar has found.
 */
export const findResultContract: EventContract<FindResult> = {
  channel: IpcChannel.BrowserFindResult,
  payload: findResultSchema,
};
